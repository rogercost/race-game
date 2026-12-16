async page => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(400);
  const log = [];
  const snap = async (name) => { await page.waitForTimeout(140); await page.screenshot({ path: `/tmp/opencode/${name}.png` }); };

  await page.evaluate(() => {
    const g = window.__game;
    g.__origUpdate = g.update.bind(g);
    window.__manual = true;
    g.update = (dt) => { if (!window.__manual) g.__origUpdate(dt); };
    window.__wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
    window.__step = (seconds, dt = 0.02) => { const n = Math.round(seconds / dt); for (let i = 0; i < n; i++) g.__origUpdate(dt); };
    window.__autopilot = (aLat = 13) => {
      g.input.getControls = () => {
        const car = g.car, track = g.track;
        if (g.state !== 'racing') return { steer: 0, throttle: 0, brake: 0 };
        const speed = car.speed;
        const ld = Math.min(20, Math.max(8, 6 + speed * 0.42));
        const target = track.poseAt(car.s + ld, 0);
        const dx = target.x - car.x, dz = target.z - car.z;
        const alpha = window.__wrap(Math.atan2(dx, dz) - car.heading);
        const steer = Math.max(-1, Math.min(1, -alpha * 2.2));
        const horizon = 8 + speed * speed / (2 * aLat) * 1.15;
        let maxKappa = 0;
        for (let d = 2; d <= horizon; d += 2) {
          const i0 = Math.floor((car.s + d) / track.ds) % track.count;
          const i1 = (i0 + 2) % track.count;
          const k = Math.abs(window.__wrap(track.samples[i1].heading - track.samples[i0].heading)) / (2 * track.ds);
          if (k > maxKappa) maxKappa = k;
        }
        const vTarget = maxKappa > 1e-4 ? Math.sqrt(aLat / maxKappa) : 99;
        let throttle = 0, brake = 0;
        if (speed > vTarget + 0.6) brake = Math.max(0.3, Math.min(1, (speed - vTarget) / 4));
        else if (speed < vTarget) throttle = 1;
        else throttle = 0.35;
        return { steer, throttle, brake };
      };
    };
    window.__toProgress = (target, maxSteps = 2200) => { let n = 0; while (g.car.progress < target && g.state === 'racing' && n < maxSteps) { g.__origUpdate(0.02); n++; } return n; };
    window.__carInfo = () => {
      const g = window.__game, c = g.car;
      return { state: g.state, elapsed: +g.elapsed.toFixed(2), progress: +c.progress.toFixed(1), speedKmh: Math.round(c.speed * 3.6), slip: +c.slip.toFixed(2), slipDeg: +(c.slipAngle * 57.3).toFixed(1), lateral: +c.lateral.toFixed(2), onRoad: c.onRoad, smoke: g.effects.smoke.items.filter(i => i.active).length, dust: g.effects.dust.items.filter(i => i.active).length, skid: g.effects.skidCount };
    };
  });

  // --- 1. Full autopilot lap with current tuning (new best) -----------------
  await page.click('#btn-start');
  await page.evaluate(() => { window.__step(3.4); window.__autopilot(14.5); window.__toProgress(900, 2400); window.__step(0.06); });
  log.push({ lap: await page.evaluate(() => {
    const g = window.__game;
    return { state: g.state, results: g.results, badgeHidden: document.getElementById('results-badge').classList.contains('is-hidden'), active: document.activeElement?.id, menuWasHidden: document.getElementById('screen-results').classList.contains('is-hidden') ? 'hidden!' : 'visible', attempts: [...document.querySelectorAll('#attempts-list li')].map(li => li.innerText.replace(/\n/g, ' | ')) };
  }) });
  await snap('final-results');

  // --- 2. Handling checks: brake-tap slide, recovery, reset, full-lock slide -
  await page.click('#btn-again');
  await page.evaluate(() => {
    const g = window.__game;
    window.__step(3.3);
    g.input.getControls = () => ({ steer: 0, throttle: 1, brake: 0 });
    window.__step(1.9);
    g.input.getControls = () => ({ steer: 0.55, throttle: 1, brake: 0 });
    window.__step(0.35);
  });
  log.push({ beforeBrakeTap: await page.evaluate(() => window.__carInfo()) });
  await page.evaluate(() => { window.__game.input.getControls = () => ({ steer: 0.8, throttle: 0, brake: 1 }); window.__step(0.28); });
  log.push({ brakeTap: await page.evaluate(() => window.__carInfo()) });
  await snap('final-braketap');
  await page.evaluate(() => { window.__game.input.getControls = () => ({ steer: 0.5, throttle: 1, brake: 0 }); window.__step(0.5); });
  log.push({ afterThrottle: await page.evaluate(() => window.__carInfo()) });

  await page.keyboard.press('KeyR');
  await page.evaluate(() => {
    const g = window.__game;
    window.__step(0.02);
    g.input.getControls = () => ({ steer: 0, throttle: 1, brake: 0 });
    window.__step(1.95);
    g.input.getControls = () => ({ steer: 1, throttle: 1, brake: 0 });
    window.__step(0.5);
  });
  log.push({ fullLockSlide: await page.evaluate(() => window.__carInfo()) });
  await snap('final-slide');
  await page.evaluate(() => { window.__game.input.getControls = () => ({ steer: 0, throttle: 0, brake: 0 }); window.__step(0.5); });
  log.push({ slideRecovered: await page.evaluate(() => window.__carInfo()) });

  return JSON.stringify(log, null, 1);
}
