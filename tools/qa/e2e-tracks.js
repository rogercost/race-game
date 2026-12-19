async page => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(500);
  const log = [];

  const snapshot = () => page.evaluate(() => {
    const g = window.__game;
    const tiles = [...document.querySelectorAll('.track-tile')];
    const lb = [...document.querySelectorAll('#menu-leaderboard .leaderboard-row')].map((li) => li.textContent);
    return {
      state: g.state,
      trackId: g.trackId,
      trackName: g.currentDef?.name,
      trackLength: Math.round(g.track.length),
      tiles: tiles.length,
      selectedTile: tiles.find((b) => b.classList.contains('is-selected'))?.dataset.trackId,
      menuTrackName: document.getElementById('track-name')?.textContent,
      menuLeaderboard: lb,
      inputValue: document.getElementById('player-name')?.value,
      bestStrip: document.getElementById('menu-best')?.textContent,
    };
  });

  log.push({ initial: await snapshot() });
  await page.screenshot({ path: '/tmp/opencode/tracks-menu.png' });

  // Pick a driver name.
  await page.fill('#player-name', 'Tester');
  log.push({ nameTyped: await snapshot() });

  // Visit every track and verify the world swaps and previews render.
  const ids = ['original', 'desert', 'safari', 'mountains', 'pine', 'city', 'farms', 'airport'];
  const visited = [];
  for (const id of ids) {
    await page.click(`.track-tile[data-track-id="${id}"]`);
    await page.waitForTimeout(350);
    const info = await page.evaluate(() => {
      const g = window.__game;
      let meshes = 0;
      g.world.group.traverse((o) => { if (o.isMesh) meshes++; });
      return {
        id: g.trackId,
        name: g.currentDef.name,
        len: Math.round(g.track.length),
        meshes,
        bg: g.scene.background?.getHexString?.(),
        swatch: document.querySelector('.track-info')?.textContent?.slice(0, 80),
        offroad: document.getElementById('offroad-pill')?.textContent,
      };
    });
    visited.push(info);
    await page.screenshot({ path: `/tmp/opencode/track-${id}.png` });
  }
  log.push({ visited });

  // Settle on desert and finish a simulated lap to exercise the leaderboard.
  await page.click('.track-tile[data-track-id="desert"]');
  await page.waitForTimeout(300);
  const finishInfo = await page.evaluate(() => {
    const g = window.__game;
    g.startRun();
    g._go();
    g.elapsed = 42.123;
    g.runTopSpeed = 30;
    g.finishRun();
    return {
      state: g.state,
      rankNote: document.getElementById('results-rank-note')?.textContent,
      resultsLeaderboard: [...document.querySelectorAll('#results-leaderboard .leaderboard-row')].map((li) => li.textContent),
      resultsTrack: document.getElementById('results-track-name')?.textContent,
      bestStrip: document.getElementById('results-best')?.textContent,
      keys: Object.keys(localStorage).sort(),
    };
  });
  log.push({ finishDesert: finishInfo });
  await page.screenshot({ path: '/tmp/opencode/tracks-results.png' });

  await page.click('#btn-menu-results');
  await page.waitForTimeout(350);
  log.push({ menuAfterDesert: await snapshot() });

  // Another track has its own (empty) leaderboard and no ghost.
  await page.click('.track-tile[data-track-id="safari"]');
  await page.waitForTimeout(300);
  log.push({ safari: await snapshot() });

  // Add a second desert time under another name, then confirm sorting.
  await page.evaluate(() => {
    const g = window.__game;
    g.selectTrack('desert');
    g.playerName = 'Ace';
    g.startRun();
    g._go();
    g.elapsed = 39.5;
    g.runTopSpeed = 32;
    g.finishRun();
  });
  await page.waitForTimeout(150);
  await page.click('#btn-menu-results');
  await page.waitForTimeout(300);
  log.push({ desertTwoEntries: await snapshot() });

  // Reload: remembered track/name/leaderboards persist.
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(400);
  log.push({ afterReload: await snapshot() });

  return JSON.stringify(log, null, 1);
}
