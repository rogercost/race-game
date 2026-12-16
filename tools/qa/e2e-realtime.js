async page => {
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(600);
  const log = [];
  const grab = () => page.evaluate(() => {
    const g = window.__game; const c = g.car;
    return {
      state: g.state, elapsed: +g.elapsed.toFixed(2), speedKmh: Math.round(c.speed * 3.6), lateral: +c.lateral.toFixed(2),
      heading: +(c.heading * 57.3).toFixed(0), slip: +c.slip.toFixed(2), onRoad: c.onRoad,
      active: document.activeElement?.id || document.activeElement?.tagName,
      pausedVisible: !document.getElementById('screen-pause').classList.contains('is-hidden'),
      menuVisible: !document.getElementById('screen-menu').classList.contains('is-hidden'),
      resultsVisible: !document.getElementById('screen-results').classList.contains('is-hidden'),
      muted: g.audio.muted, audioReady: g.audio.ready, audioState: g.audio.ctx ? g.audio.ctx.state : 'none',
      manual: window.__manual === true,
    };
  });

  log.push({ menu: await grab() });
  await page.screenshot({ path: '/tmp/opencode/real-menu.png' });

  // Start with Enter (Start button should be focused)
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.state === 'racing', null, { timeout: 15000 });
  log.push({ racing: await grab() });

  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1400);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(800);
  log.push({ turning: await grab() });
  await page.screenshot({ path: '/tmp/opencode/real-drive.png' });
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowDown');
  log.push({ braked: await grab() });

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(120);
  log.push({ reset: await grab() });

  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  log.push({ paused: await grab() });
  await page.screenshot({ path: '/tmp/opencode/real-pause.png' });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  log.push({ resumed: await grab() });

  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(200);
  log.push({ restartedFromPause: await grab() });

  await page.waitForFunction(() => window.__game.state === 'racing', null, { timeout: 15000 });
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(100);
  log.push({ muted: await grab() });
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(100);

  // Quit to menu via pause overlay button
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  await page.click('#btn-menu-pause');
  await page.waitForTimeout(300);
  log.push({ backToMenu: await grab() });

  return JSON.stringify(log, null, 1);
}
