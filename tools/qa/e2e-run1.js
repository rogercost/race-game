async page => {
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(300);

  const setup = await page.evaluate(() => {
    const g = window.__game;
    if (!g) return 'no game';
    g.__origUpdate = g.update.bind(g);
    window.__manual = true;
    g.update = (dt) => { if (!window.__manual) g.__origUpdate(dt); };
    window.__wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
    window.__step = (seconds, dt = 0.02) => {
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) g.__origUpdate(dt);
    };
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
    return 'installed';
  });
  console.log('setup:', setup);

  // Start via the real UI button.
  await page.click('#btn-start');
  await page.evaluate(() => { window.__step(3.4); }); // through countdown + ~0.85s of racing
  const s0 = await page.evaluate(() => ({ state: window.__game.state, elapsed: +window.__game.elapsed.toFixed(2) }));
  console.log('after start step:', JSON.stringify(s0));

  await page.evaluate(() => { window.__autopilot(11.5); window.__step(1.7); });
  await page.waitForTimeout(120);
  await page.screenshot({ path: '/tmp/opencode/e2e-straight.png' });

  const marks = [120, 235, 330, 440, 570, 660];
  let prev = 0;
  for (const target of marks) {
    const info = await page.evaluate((target) => {
      const g = window.__game;
      let guard = 0;
      while (g.car.progress < target && g.state === 'racing' && guard < 1200) {
        g.__origUpdate(0.02);
        guard++;
      }
      return {
        state: g.state,
        progress: +g.car.progress.toFixed(1),
        elapsed: +g.elapsed.toFixed(2),
        speed: Math.round(g.car.speed * 3.6),
        slip: +g.car.slip.toFixed(2),
        onRoad: g.car.onRoad,
        lateral: +g.car.lateral.toFixed(1),
      };
    }, target);
    console.log('mark', target, JSON.stringify(info));
    await page.waitForTimeout(120);
    await page.screenshot({ path: `/tmp/opencode/e2e-${target}.png` });
    prev = target;
  }

  // Finish the lap
  const fin = await page.evaluate(() => {
    const g = window.__game;
    let guard = 0;
    while (g.state === 'racing' && guard < 1500) { g.__origUpdate(0.02); guard++; }
    return {
      state: g.state,
      elapsed: +g.elapsed.toFixed(3),
      results: g.results,
      history: g.save.history,
      best: { time: g.save.best?.time, samples: g.save.best?.samples?.length },
      resultsTimeText: document.getElementById('results-time').textContent,
      resultsBestText: document.getElementById('results-best').textContent,
      active: document.activeElement?.id,
    };
  });
  console.log('finish:', JSON.stringify(fin));
  await page.evaluate(() => { window.__step(0.3); });
  await page.waitForTimeout(250);
  await page.screenshot({ path: '/tmp/opencode/e2e-results.png' });
  return 'ok';
}
