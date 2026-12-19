async page => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(300);
  const log = [];

  await page.evaluate(() => {
    const g = window.__game;
    g.__origUpdate = g.update.bind(g);
    window.__manual = true;
    g.update = (dt) => { if (!window.__manual) g.__origUpdate(dt); };
    window.__step = (seconds, dt = 1 / 60) => {
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) g.__origUpdate(dt);
    };
  });

  // Pick city track + name, then run a full autopilot lap through the real game loop.
  await page.click('.track-tile[data-track-id="city"]');
  await page.fill('#player-name', 'Browser Bot');
  const lap = await page.evaluate(() => {
    const g = window.__game;
    const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
    const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
    g.startRun();
    const origGet = g.input.getControls.bind(g.input);
    g.input.getControls = () => {
      const car = g.car;
      if (!car || g.state !== 'racing') return origGet();
      const track = g.track;
      const ld = clamp(6 + car.speed * 0.46, 8, 26);
      const target = track.poseAt(car.s + ld, 0);
      const alpha = wrap(Math.atan2(target.x - car.x, target.z - car.z) - car.heading);
      const steer = clamp(-alpha * 2.4, -1, 1);
      const horizon = 8 + (car.speed * car.speed) / (2 * 7.0);
      let maxKappa = 0;
      for (let d = 2; d <= horizon; d += 2) {
        const i0 = Math.floor((car.s + d) / track.ds) % track.count;
        const i1 = (i0 + 2) % track.count;
        const k = Math.abs(wrap(track.samples[i1].heading - track.samples[i0].heading)) / (2 * track.ds);
        if (k > maxKappa) maxKappa = k;
      }
      const vTarget = maxKappa > 1e-4 ? Math.sqrt(12 / maxKappa) : 99;
      let throttle = 0;
      let brake = 0;
      if (car.speed > vTarget + 0.5) brake = clamp((car.speed - vTarget) / 3.5, 0.25, 1);
      else if (car.speed < vTarget - 0.15) throttle = 1;
      else throttle = 0.3;
      return { steer, throttle, brake };
    };
    window.__step(3.0); // countdown -> racing
    const stateAtGo = g.state;
    let simT = 0;
    while (g.state === 'racing' && simT < 120) {
      window.__step(1 / 60, 1 / 60);
      simT += 1 / 60;
    }
    return {
      stateAtGo,
      stateAfter: g.state,
      simT: +simT.toFixed(2),
      elapsed: +g.elapsed.toFixed(2),
      resultsTime: document.getElementById('results-time').textContent,
      rankNote: document.getElementById('results-rank-note').textContent,
      leaderboard: [...document.querySelectorAll('#results-leaderboard .leaderboard-row')].map((li) => li.textContent),
      trackName: document.getElementById('results-track-name').textContent,
      stored: Object.keys(localStorage).sort(),
    };
  });
  log.push({ cityLap: lap });
  await page.screenshot({ path: '/tmp/opencode/tracks-race-results.png' });

  // Race again: the stored ghost should appear; step through the countdown.
  const ghost = await page.evaluate(() => {
    const g = window.__game;
    g.startRun();
    window.__step(3.0);
    return {
      state: g.state,
      hasGhostPlayer: !!g.ghostPlayer,
      ghostVisible: g.ghostRoadster.root.visible,
      bestTime: g.prevBestTime,
    };
  });
  log.push({ ghostRun: ghost });

  // Back to menu, verify leaderboard shows the lap and track persists.
  await page.evaluate(() => { const g = window.__game; g.pause(); g.toMenu(); });
  await page.waitForTimeout(100);
  log.push({
    menu: await page.evaluate(() => {
      const g = window.__game;
      return {
        state: g.state,
        trackId: g.trackId,
        name: g.playerName,
        lb: [...document.querySelectorAll('#menu-leaderboard .leaderboard-row')].map((li) => li.textContent),
        best: document.getElementById('menu-best').textContent,
      };
    }),
  });

  // Pause screen -> main menu works from a themed track too.
  const pauseFlow = await page.evaluate(() => {
    const g = window.__game;
    g.startRun();
    window.__step(0.5);
    g.pause();
    const paused = g.state === 'paused';
    g.resume();
    return { paused, resumed: g.state };
  });
  log.push({ pauseFlow });
  return JSON.stringify(log, null, 1);
}
