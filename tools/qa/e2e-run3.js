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
    window.__toProgress = (target, maxSteps = 1800) => { let n = 0; while (g.car.progress < target && g.state === 'racing' && n < maxSteps) { g.__origUpdate(0.02); n++; } return n; };
  });

  // --- Slower run: should not beat the 34.780 best ---------------------------
  await page.click('#btn-start');
  await page.evaluate(() => { window.__step(3.4); window.__autopilot(9.2); });
  let state = await page.evaluate(() => { window.__toProgress(140); const g = window.__game; return { delta: document.getElementById('delta').textContent, cls: document.getElementById('delta').className, best: document.getElementById('time-best').textContent }; });
  log.push({ slowMid: state });
  await snap('e2e3-slow-delta');
  state = await page.evaluate(() => {
    const g = window.__game; window.__toProgress(900, 2600);
    return {
      state: g.state, time: g.results?.time, isNewBest: g.results?.isNewBest, delta: g.results?.delta, best: g.results?.bestTime,
      badgeHidden: document.getElementById('results-badge').classList.contains('is-hidden'),
      deltaText: document.getElementById('results-delta').textContent, deltaClass: document.getElementById('results-delta').className,
      timeText: document.getElementById('results-time').textContent,
      attempts: [...document.querySelectorAll('#attempts-list li')].map(li => li.innerText.replace(/\n/g, ' | ')),
    };
  });
  log.push({ slowFinish: state });
  await snap('e2e3-results-slow');

  // --- Main Menu → Start → manual drive: slide, runoff, pause, reset --------
  await page.click('#btn-menu-results');
  await page.waitForTimeout(250);
  state = await page.evaluate(() => ({ state: window.__game.state, menuBest: document.getElementById('menu-best').innerText, startHidden: document.getElementById('screen-menu').classList.contains('is-hidden'), active: document.activeElement?.id, touchOn: document.body.classList.contains('touch-on') }));
  log.push({ backToMenu: state });
  await snap('e2e3-menu-best');

  await page.click('#btn-start');
  await page.evaluate(() => {
    const g = window.__game;
    window.__step(3.3);
    g.input.getControls = () => ({ steer: 0, throttle: 1, brake: 0 });
    window.__step(1.45);
    g.input.getControls = () => ({ steer: 1, throttle: 1, brake: 0 });
    window.__step(0.56);
  });
  state = await page.evaluate(() => {
    const g = window.__game; const c = g.car;
    return { state: g.state, elapsed: +g.elapsed.toFixed(2), speedKmh: Math.round(c.speed * 3.6), slip: +c.slip.toFixed(2), slipDeg: +(c.slipAngle * 57.3).toFixed(1), onRoad: c.onRoad, lateral: +c.lateral.toFixed(2), smokeActive: g.effects.smoke.items.filter(i => i.active).length, skidSegments: g.effects.skidCount };
  });
  log.push({ slide: state });
  await snap('e2e3-slide');

  await page.evaluate(() => { window.__step(0.95); });
  state = await page.evaluate(() => {
    const g = window.__game; const c = g.car;
    return { state: g.state, elapsed: +g.elapsed.toFixed(2), speedKmh: Math.round(c.speed * 3.6), onRoad: c.onRoad, lateral: +c.lateral.toFixed(2), offroadPill: !document.getElementById('offroad-pill').classList.contains('is-hidden'), dustActive: g.effects.dust.items.filter(i => i.active).length };
  });
  log.push({ runoff: state });
  await snap('e2e3-runoff');

  await page.keyboard.press('Escape');
  state = await page.evaluate(() => ({ state: window.__game.state, pauseVisible: !document.getElementById('screen-pause').classList.contains('is-hidden') }));
  log.push({ paused: state });
  await snap('e2e3-pause');
  await page.keyboard.press('Escape');
  state = await page.evaluate(() => ({ state: window.__game.state, pauseHidden: document.getElementById('screen-pause').classList.contains('is-hidden') }));
  log.push({ resumed: state });

  await page.evaluate(() => window.__step(0.2));
  await page.keyboard.press('KeyR');
  state = await page.evaluate(() => {
    const g = window.__game; const c = g.car;
    return { state: g.state, afterResetLateral: +c.lateral.toFixed(2), speed: +c.speed.toFixed(2), onRoad: c.onRoad, progressKept: +c.progress.toFixed(1), inputAfter: g.input.getControls() };
  });
  log.push({ reset: state });
  await snap('e2e3-after-reset');

  return JSON.stringify(log, null, 1);
}
