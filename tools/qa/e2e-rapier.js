async page => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(500);
  const log = [];
  const snap = async (name) => { await page.waitForTimeout(160); await page.screenshot({ path: `/tmp/opencode/${name}.png` }); };

  await page.evaluate(() => {
    const g = window.__game;
    g.__origUpdate = g.update.bind(g);
    window.__manual = true;
    g.update = (dt) => { if (!window.__manual) g.__origUpdate(dt); };
    window.__wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
    window.__step = (seconds, dt = 0.02) => { const n = Math.round(seconds / dt); for (let i = 0; i < n; i++) g.__origUpdate(dt); };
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
    window.__toProgress = (target, maxSteps = 4000) => {
      let n = 0;
      while (g.car.progress < target && g.state === 'racing' && n < maxSteps) { g.__origUpdate(0.02); n++; }
      return n;
    };
    window.__carInfo = () => {
      const c = g.car;
      return { state: g.state, elapsed: +g.elapsed.toFixed(2), progress: +c.progress.toFixed(1), s: +c.s.toFixed(1), x: +c.x.toFixed(1), z: +c.z.toFixed(1), speedKmh: Math.round(c.speed * 3.6), slipDeg: +(c.slipAngle * 57.3).toFixed(1), onRoad: c.onRoad, contacts: c.wheelCount, y: +c.y.toFixed(2) };
    };
  });

  await page.click('#btn-start');
  await page.evaluate(() => { window.__step(3.3); window.__autopilot(8); window.__step(1.9); });
  log.push({ launch: await page.evaluate(() => window.__carInfo()) });
  await snap('rp-launch');

  const marks = [250, 400, 470, 560, 650, 760, 850, 965];
  for (const m of marks) {
    await page.evaluate((m) => { window.__toProgress(m); }, m);
    log.push({ ['mark' + m]: await page.evaluate(() => window.__carInfo()) });
    await snap(`rp-${m}`);
  }
  await page.evaluate(() => { window.__toProgress(window.__game.track.length + 4, 6000); window.__step(0.06); });
  log.push({ finish: await page.evaluate(() => {
    const g = window.__game;
    return { state: g.state, results: g.results, active: document.activeElement?.id, timeText: document.getElementById('results-time').textContent, attempts: [...document.querySelectorAll('#attempts-list li')].map(li => li.innerText.replace(/\n/g, ' | ')) };
  }) });
  await snap('rp-results');
  return JSON.stringify(log, null, 1);
}
