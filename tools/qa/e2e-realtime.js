async page => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(500);
  const log = [];
  const grab = () => page.evaluate(() => {
    const g = window.__game;
    return {
      state: g.state, active: document.activeElement?.id || document.activeElement?.tagName,
      speedKmh: Math.round(g.car.speed * 3.6), progress: +g.car.progress.toFixed(1), lateral: +g.car.lateral.toFixed(2),
      elapsed: +g.elapsed.toFixed(2), audioReady: g.audio.ready, muted: g.audio.muted,
      mutedUi: document.body.classList.contains('is-muted'),
      menuVisible: !document.getElementById('screen-menu').classList.contains('is-hidden'),
      pauseVisible: !document.getElementById('screen-pause').classList.contains('is-hidden'),
    };
  });

  log.push({ menu: await grab() });
  // Keyboard-first flow: Start is focused, Enter starts the run.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.state === 'racing', null, { timeout: 30000 });
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__game.car.speed * 3.6 > 20, null, { timeout: 20000 });
  log.push({ driving: await grab() });
  await page.keyboard.up('ArrowUp');

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(160);
  log.push({ afterReset: await grab() });

  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  log.push({ paused: await grab() });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  log.push({ resumed: await grab() });

  await page.keyboard.press('KeyM');
  await page.waitForTimeout(150);
  log.push({ muted: await grab() });
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(100);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.click('#btn-menu-pause');
  await page.waitForTimeout(350);
  log.push({ backToMenu: await grab() });

  return JSON.stringify(log, null, 1);
}
