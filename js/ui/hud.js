/**
 * HUD & Graphical UI Canvas Renderer
 * Renders retro title banners, animated scoreboard cards, medals, and skin selectors on Canvas.
 */
class HUD {
  constructor() {
    this.scoreAnimationValue = 0;
    this.isNewRecord = false;
    this.medalSparkleTime = 0;
  }

  /**
   * Draw Retro Arcade Title Screen
   */
  drawMenu(ctx, selectedSkinId, difficulty) {
    const w = CONFIG.WORLD.WIDTH;
    const h = CONFIG.WORLD.HEIGHT;

    // 1. Logo Banner
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';

    // Title Dropshadow
    ctx.font = '26px "Press Start 2P", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('FLAPPY', w / 2 + 3, 143);
    ctx.fillText('ULTRA', w / 2 + 3, 183);

    // Title Front
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('FLAPPY', w / 2, 140);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('ULTRA', w / 2, 180);

    // Subtitle badge
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('PRESS SPACE OR TAP', w / 2, 380);

    // Skin Picker UI Box
    this.drawSkinSelector(ctx, selectedSkinId, w / 2, 440);

    // High Score Reminder
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`BEST: ${window.storage.getHighScore()}`, w / 2, 530);

    ctx.restore();
  }

  /**
   * Draw Skin Selection Selector
   */
  drawSkinSelector(ctx, selectedSkinId, centerX, centerY) {
    ctx.save();
    const boxW = 260;
    const boxH = 55;
    const boxX = centerX - boxW / 2;
    const boxY = centerY - boxH / 2;

    // Container box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    // Skins list
    const skinCount = CONFIG.SKINS.length;
    const slotW = boxW / skinCount;

    for (let i = 0; i < skinCount; i++) {
      const skin = CONFIG.SKINS[i];
      const slotCenterX = boxX + slotW * i + slotW / 2;
      const slotCenterY = centerY;

      if (skin.id === selectedSkinId) {
        // Highlight active skin slot
        ctx.fillStyle = 'rgba(245, 158, 11, 0.3)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxX + slotW * i + 4, boxY + 4, slotW - 8, boxH - 8, 6);
        ctx.fill();
        ctx.stroke();
      }

      // Draw Mini Bird Preview in slot
      this.drawMiniBird(ctx, skin, slotCenterX, slotCenterY - 2);

      // Mini hotkey indicator (1, 2, 3, 4)
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillStyle = skin.id === selectedSkinId ? '#f59e0b' : '#64748b';
      ctx.textAlign = 'center';
      ctx.fillText(`[${i + 1}]`, slotCenterX, slotCenterY + 20);
    }

    ctx.restore();
  }

  drawMiniBird(ctx, skin, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = skin.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.eyeColor;
    ctx.beginPath();
    ctx.arc(4, -2, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.pupilColor;
    ctx.beginPath();
    ctx.arc(5, -2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.beakColor;
    ctx.beginPath();
    ctx.moveTo(6, 0); ctx.lineTo(11, 1.5); ctx.lineTo(6, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draw "GET READY" Overlay
   */
  drawReady(ctx) {
    const w = CONFIG.WORLD.WIDTH;
    ctx.save();
    ctx.textAlign = 'center';

    // Banner Text
    ctx.font = '20px "Press Start 2P", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('GET READY!', w / 2 + 2, 192);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('GET READY!', w / 2, 190);

    // Tap Icon Graphic
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('TAP OR PRESS SPACE', w / 2, 360);

    // Hand indicator arrow animation
    const bounce = Math.sin(Date.now() * 0.008) * 8;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(w / 2, 385 + bounce);
    ctx.lineTo(w / 2 - 12, 405 + bounce);
    ctx.lineTo(w / 2 + 12, 405 + bounce);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Animated Game Over Scoreboard Card (Centered Score & Best)
   */
  drawGameOver(ctx, currentScore, highScore, isNewHigh, progressDt) {
    const w = CONFIG.WORLD.WIDTH;
    const h = CONFIG.WORLD.HEIGHT;

    ctx.save();
    ctx.textAlign = 'center';

    // 1. GAME OVER Title
    ctx.font = '22px "Press Start 2P", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('GAME OVER', w / 2 + 2, 162);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('GAME OVER', w / 2, 160);

    // 2. Scoreboard Box (Centered layout)
    const cardW = 240;
    const cardH = 150;
    const cardX = (w - cardW) / 2;
    const cardY = 195;

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    // Subtle inner border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(cardX + 6, cardY + 6, cardW - 12, cardH - 12);

    // 3. Centered Score Section
    ctx.textAlign = 'center';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('SCORE', w / 2, cardY + 32);

    ctx.font = '20px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${Math.round(currentScore)}`, w / 2, cardY + 58);

    // Divider line
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cardX + 24, cardY + 74);
    ctx.lineTo(cardX + cardW - 24, cardY + 74);
    ctx.stroke();

    // 4. Centered Best Score Section
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('BEST', w / 2, cardY + 98);

    ctx.font = '20px "Press Start 2P", monospace';
    ctx.fillStyle = isNewHigh ? '#fbbf24' : '#ffffff';
    ctx.fillText(`${highScore}`, w / 2, cardY + 126);

    // "NEW" Flash Badge
    if (isNewHigh) {
      this.drawNewBadge(ctx, w / 2 + 54, cardY + 92);
    }

    // 5. Restart Instruction
    ctx.textAlign = 'center';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS SPACE TO REPLAY', w / 2, 385);

    ctx.restore();
  }

  drawNewBadge(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-16, -8, 32, 16, 4);
    ctx.fill();

    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('NEW', 0, 4);
    ctx.restore();
  }
}
