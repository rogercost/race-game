async page => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(500);
  const log = [];
  const grab = () => page.evaluate(() => {
    const g = window.__game; const c = g.car;
    const cs = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : 'missing'; };
    return {
      state: g.state, w: innerWidth, h: innerHeight, touchDetected: g.detectedTouch, touchChoice: g.touchChoice,
      touchOnClass: document.body.classList.contains('touch-on'), touchControlsDisplay: cs('#touch-controls'),
      touchControlsRect: (() => { const r = document.getElementById('touch-controls').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      gasRect: (() => { const r = document.querySelector('[data-touch="gas"]').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      timerRect: (() => { const r = document.querySelector('.timer-card').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      minimapRect: (() => { const r = document.querySelector('.minimap-card').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      speedoRect: (() => { const r = document.querySelector('.speedo-card').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      buttonsRect: (() => { const r = document.querySelector('.hud-right').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      speedKmh: Math.round(c.speed * 3.6), heading: +(c.heading * 57.3).toFixed(0), lateral: +c.lateral.toFixed(2),
      controls: g.input.getControls(),
      pressed: [...document.querySelectorAll('.touch-btn.is-pressed')].map(e => e.dataset.touch),
    };
  });

  await page.evaluate(() => {
    const g = window.__game;
    g.__origUpdate = g.update.bind(g);
    window.__manual = true;
    g.update = (dt) => { if (!window.__manual) g.__origUpdate(dt); };
    window.__step = (seconds, dt = 0.02) => { const n = Math.round(seconds / dt); for (let i = 0; i < n; i++) g.__origUpdate(dt); };
  });

  log.push({ menu: await grab() });
  await page.waitForTimeout(150);
  await page.screenshot({ path: '/tmp/opencode/m-menu.png' });

  await page.tap('#btn-start');
  await page.evaluate(() => window.__step(3.0));
  log.push({ racing: await grab() });
  await page.waitForTimeout(150);
  await page.screenshot({ path: '/tmp/opencode/m-race.png' });

  // Hold GAS through synthetic touch pointer events
  await page.locator('[data-touch="gas"]').dispatchEvent('pointerdown', { pointerId: 11, pointerType: 'touch', isPrimary: true, bubbles: true });
  await page.evaluate(() => window.__step(1.2));
  log.push({ gasHeld: await grab() });
  await page.waitForTimeout(120);
  await page.screenshot({ path: '/tmp/opencode/m-gas.png' });

  // Steer right too
  await page.locator('[data-touch="right"]').dispatchEvent('pointerdown', { pointerId: 12, pointerType: 'touch', bubbles: true });
  await page.evaluate(() => window.__step(0.5));
  log.push({ steerHeld: await grab() });
  await page.waitForTimeout(120);
  await page.screenshot({ path: '/tmp/opencode/m-steer.png' });

  await page.locator('[data-touch="right"]').dispatchEvent('pointerup', { pointerId: 12, pointerType: 'touch', bubbles: true });
  await page.locator('[data-touch="gas"]').dispatchEvent('pointerup', { pointerId: 11, pointerType: 'touch', bubbles: true });
  log.push({ released: await grab() });

  // Landscape layout
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__step(0.1));
  log.push({ landscape: await grab() });
  await page.waitForTimeout(150);
  await page.screenshot({ path: '/tmp/opencode/m-landscape.png' });

  // Pause via HUD button, then resume via button
  const hit = await page.evaluate(() => {
    const r = document.getElementById('btn-pause').getBoundingClientRect();
    const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], hit: el ? (el.id || el.className || el.tagName) : null };
  });
  log.push({ pauseHitTarget: hit });
  try { await page.tap('#btn-pause', { timeout: 4000 }); } catch (e) { log.push({ tapPauseError: String(e).slice(0, 200) }); }
  log.push({ paused: await grab() });
  await page.waitForTimeout(150);
  await page.screenshot({ path: '/tmp/opencode/m-pause.png' });
  try { await page.tap('#btn-resume', { timeout: 4000 }); } catch (e) { log.push({ tapResumeError: String(e).slice(0, 200) }); }
  log.push({ resumed: await grab() });

  // Back to portrait, open pause + menu
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  try { await page.tap('#btn-pause', { timeout: 4000 }); } catch (e) { log.push({ tapPause2Error: String(e).slice(0, 200) }); }
  await page.waitForTimeout(200);
  await page.screenshot({ path: '/tmp/opencode/m-pause-portrait.png' });
  try { await page.tap('#btn-menu-pause', { timeout: 4000 }); } catch (e) { log.push({ tapMenuError: String(e).slice(0, 200) }); }
  await page.waitForTimeout(350);
  log.push({ menuAgain: await grab() });
  await page.screenshot({ path: '/tmp/opencode/m-menu2.png' });

  return JSON.stringify(log, null, 1);
}
