async page => {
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
    window.__toProgress = (target, maxSteps = 1500) => {
      let n = 0;
      while (g.car.progress < target && g.state === 'racing' && n < maxSteps) { g.__origUpdate(0.02); n++; }
      return n;
    };
  });

  const menu = await page.evaluate(() => ({
    state: window.__game.state,
    best: document.getElementById('menu-best').innerText,
    savedTime: window.__game.save.best?.time,
    touchOn: document.body.classList.contains('touch-on'),
    active: document.activeElement?.id,
  }));
  log.push({ menu });

  await page.click('#btn-start');
  await page.evaluate(() => { window.__step(3.4); window.__autopilot(15.5); window.__step(1.7); });
  await snap('e2e2-ghost-launch');

  await page.evaluate(() => { window.__toProgress(112); });
  let info = await page.evaluate(() => {
    const g = window.__game;
    return {
      progress: +g.car.progress.toFixed(1), elapsed: +g.elapsed.toFixed(2),
      deltaText: document.getElementById('delta').textContent, deltaClass: document.getElementById('delta').className,
      ghostVisible: g.ghostRoadster.root.visible, ghostPos: g.ghostPos ? [+g.ghostPos.x.toFixed(1), +g.ghostPos.z.toFixed(1)] : null,
      bestText: document.getElementById('time-best').textContent,
    };
  });
  log.push({ t1: info });
  await snap('e2e2-ghost-t1');

  await page.evaluate(() => { window.__toProgress(356); });
  info = await page.evaluate(() => {
    const g = window.__game;
    return {
      progress: +g.car.progress.toFixed(1), elapsed: +g.elapsed.toFixed(2),
      deltaText: document.getElementById('delta').textContent, deltaClass: document.getElementById('delta').className,
      x: +g.car.x.toFixed(1), z: +g.car.z.toFixed(1), speed: Math.round(g.car.speed * 3.6),
    };
  });
  log.push({ hairpin: info });
  await snap('e2e2-hairpin');

  await page.evaluate(() => { window.__toProgress(900, 2200); });
  info = await page.evaluate(() => {
    const g = window.__game;
    return {
      state: g.state, results: g.results, history: g.save.history,
      bestTime: g.save.best?.time, bestSamples: g.save.best?.samples?.length,
      badgeHidden: document.getElementById('results-badge').classList.contains('is-hidden'),
      deltaText: document.getElementById('results-delta').textContent, deltaClass: document.getElementById('results-delta').className,
      timeText: document.getElementById('results-time').textContent,
      attempts: [...document.querySelectorAll('#attempts-list li')].map(li => li.innerText.replace(/\n/g, ' | ')),
      active: document.activeElement?.id,
    };
  });
  log.push({ finish: info });
  await snap('e2e2-results');
  return JSON.stringify(log, null, 1);
}
