async page => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(500);
  const log = [];
  const snap = async (name) => { await page.waitForTimeout(170); await page.screenshot({ path: `/tmp/opencode/${name}.png` }); };

  await page.evaluate(() => {
    const g = window.__game;
    g.__origUpdate = g.update.bind(g);
    window.__manual = true;
    g.update = (dt) => { if (!window.__manual) g.__origUpdate(dt); };
    window.__wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
    window.__step = (seconds, dt = 0.02) => { const n = Math.round(seconds / dt); for (let i = 0; i < n; i++) g.__origUpdate(dt); };
    window.__input = (fn) => { g.input.getControls = typeof fn === 'function' ? fn : () => fn; };
    window.__autopilot = (aLat = 8) => {
      g.input.getControls = () => {
        const car = g.car, track = g.track, p = g.physics.cfg;
        if (g.state !== 'racing') return { steer: 0, throttle: 0, brake: 0 };
        const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
        const wrap = window.__wrap;
        const speed = car.speed;
        const genSpeed = Math.hypot(car.vx, car.vz);
        let steer = 0;
        if (genSpeed > 0.8) {
          const ld = clamp(8 + speed * 0.5, 5, 26);
          const target = track.poseAt(car.s + ld, 0);
          const dirT = Math.atan2(target.x - car.x, target.z - car.z);
          const velDir = Math.atan2(car.vx, car.vz);
          const alphaV = wrap(dirT - velDir);
          const wdesV = clamp(alphaV * 4, -3, 3);
          const sinSlip = (-wdesV * genSpeed) / (p.gripDecay * Math.max(Math.abs(car.engineSpeed), 1));
          const delta = Math.asin(clamp(sinSlip, -Math.sin(0.85), Math.sin(0.85)));
          const headingTarget = dirT - delta;
          const omegaHDes = wdesV + 10 * wrap(headingTarget - car.heading);
          const sAlign = car.engineSpeed > 0 ? p.angularDecay * p.turnResist * genSpeed * wrap(velDir - car.heading) : 0;
          const sTotal = p.angularDecay * omegaHDes + 10 * (omegaHDes - car.omega);
          if (genSpeed > p.steerMinSpeed) steer = clamp(-(sTotal - sAlign) / (p.turnSpeed * Math.sqrt(genSpeed)), -1, 1);
        }
        const horizon = 6 + (speed * speed) / 8;
        let maxKappa = 0;
        for (let d = 2; d <= horizon; d += 2) {
          const i0 = Math.floor((car.s + d) / track.ds) % track.count;
          const i1 = (i0 + 2) % track.count;
          const k = Math.abs(wrap(track.samples[i1].heading - track.samples[i0].heading)) / (2 * track.ds);
          if (k > maxKappa) maxKappa = k;
        }
        const vTarget = maxKappa > 1e-4 ? Math.sqrt(aLat / maxKappa) : 99;
        let throttle = 0, brake = 0;
        if (speed > vTarget + 0.3) brake = Math.max(0.15, Math.min(1, (speed - vTarget) / 2.2));
        else if (speed < vTarget - 0.2) throttle = 1;
        else throttle = 0.3;
        return { steer, throttle, brake };
      };
    };
    window.__toProgress = (target, maxSteps = 5000) => {
      let n = 0;
      while (g.car.progress < target && g.state === 'racing' && n < maxSteps) { g.__origUpdate(0.02); n++; }
      return n;
    };
    window.__info = () => {
      const c = g.car;
      return {
        state: g.state, elapsed: +g.elapsed.toFixed(2), progress: +c.progress.toFixed(1), speedKmh: Math.round(c.speed * 3.6),
        slipDeg: +(c.slipAngle * 57.3).toFixed(1), onRoad: c.onRoad, lateral: +c.lateral.toFixed(2), contacts: c.wheelCount,
        smoke: g.effects.smoke.items.filter((i) => i.active).length, dust: g.effects.dust.items.filter((i) => i.active).length, skid: g.effects.skidCount,
        delta: document.getElementById('delta').textContent, deltaCls: document.getElementById('delta').className,
        ghostVisible: g.ghostRoadster.root.visible, y: +c.y.toFixed(2),
      };
    };
  });

  // ------------------------------------------------------------------ feel test
  await page.click('#btn-start');
  await page.evaluate(() => {
    const g = window.__game;
    window.__step(3.3);
    // Sustained full steering + throttle with no braking breaks the rear loose into a drift.
    window.__input({ steer: 0, throttle: 1, brake: 0 });
    window.__step(1.9);
    window.__input({ steer: 1, throttle: 1, brake: 0 });
    window.__step(0.9);
  });
  log.push({ drift: await page.evaluate(() => window.__info()) });
  await snap('r2-drift');
  await page.evaluate(() => {
    // Releasing steering straightens immediately.
    window.__input({ steer: 0, throttle: 0, brake: 0 });
    window.__step(0.5);
  });
  log.push({ driftReleased: await page.evaluate(() => window.__info()) });
  await snap('r2-drift-released');

  // Reset onto the straight, then check the brake-tap / power-on slide flow.
  await page.keyboard.press('KeyR');
  await page.evaluate(() => {
    window.__input({ steer: 0, throttle: 1, brake: 0 });
    window.__step(2.2);
    window.__input({ steer: 0.55, throttle: 1, brake: 0 });
    window.__step(0.45);
    window.__input({ steer: 0.75, throttle: 0, brake: 0.8 });
    window.__step(0.3);
  });
  log.push({ brakeTap: await page.evaluate(() => window.__info()) });
  await snap('r2-braketap');
  await page.evaluate(() => {
    window.__input({ steer: 0.5, throttle: 1, brake: 0 });
    window.__step(0.55);
  });
  log.push({ powerSlide: await page.evaluate(() => window.__info()) });
  await snap('r2-powerslide');

  // offroad + wall hit
  await page.keyboard.press('KeyR');
  await page.evaluate(() => {
    window.__input({ steer: 1, throttle: 1, brake: 0 });
    window.__step(0.02);
  });
  log.push({ afterReset: await page.evaluate(() => window.__info()) });
  await page.evaluate(() => {
    const g = window.__game;
    let hits = 0, maxHit = 0;
    for (let i = 0; i < 120 * 3.0; i++) {
      g.__origUpdate(0.02);
      if (g.car.wallHit > 0) { hits++; maxHit = Math.max(maxHit, g.car.wallHit); }
      if (hits === 1 && !g.__shot1) g.__shot1 = true;
    }
    window.__hits = { hits, maxHit: +maxHit.toFixed(2) };
  });
  log.push({ runoff: { ...(await page.evaluate(() => window.__info())), ...(await page.evaluate(() => window.__hits)) } });
  await snap('r2-runoff');

  // pause overlay with new world (while stopped in runoff)
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  log.push({ paused: await page.evaluate(() => ({ state: window.__game.state, active: document.activeElement?.id })) });
  await snap('r2-pause');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  log.push({ resumed: await page.evaluate(() => ({ state: window.__game.state })) });

  // -------------------------------------------------- full lap 1 (autopilot 9.5)
  await page.evaluate(() => { window.__game.input.getControls = () => ({ steer: 0, throttle: 0, brake: 0 }); });
  await page.keyboard.press('Escape'); // pause
  await page.waitForTimeout(120);
  await page.keyboard.press('KeyR'); // restart run
  await page.evaluate(() => { window.__step(3.3); window.__autopilot(8); window.__toProgress(window.__game.track.length + 4, 6000); window.__step(0.06); });
  log.push({ lap1: await page.evaluate(() => ({ state: window.__game.state, time: window.__game.results?.time, best: window.__game.results?.bestTime, newBest: window.__game.results?.isNewBest, active: document.activeElement?.id })) });
  await snap('r2-results1');

  // ------------------------------------------- lap 2 with ghost (faster autopilot)
  await page.click('#btn-again');
  await page.evaluate(() => { window.__step(3.3); window.__autopilot(12); window.__step(1.8); });
  await page.evaluate(() => { window.__toProgress(290, 2000); });
  log.push({ ghostRun: await page.evaluate(() => window.__info()) });
  await snap('r2-ghost');
  await page.evaluate(() => { window.__toProgress(window.__game.track.length + 4, 6000); window.__step(0.06); });
  log.push({ lap2: await page.evaluate(() => ({ state: window.__game.state, time: window.__game.results?.time, best: window.__game.results?.bestTime, newBest: window.__game.results?.isNewBest, delta: window.__game.results?.delta, active: document.activeElement?.id })) });
  await snap('r2-results2');

  return JSON.stringify(log, null, 1);
}
