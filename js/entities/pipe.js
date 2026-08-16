/**
 * Pipe Pair Generator & Renderer
 * Handles procedural pipe drawing, beveled highlights, moving pipes, and collision tests.
 */
class Pipe {
  constructor(x, gapY, gapHeight, themeKey = 'day', isOscillating = false) {
    this.x = x;
    this.gapY = gapY; // Center of the gap
    this.gapHeight = gapHeight;
    this.width = CONFIG.PIPE.WIDTH;
    this.capHeight = CONFIG.PIPE.CAP_HEIGHT;
    this.passed = false;
    this.themeKey = themeKey;

    // Hard difficulty vertical oscillation
    this.isOscillating = isOscillating;
    this.baseGapY = gapY;
    this.oscillationTime = Math.random() * Math.PI * 2;
  }

  update(dt, speed) {
    this.x -= speed * dt;

    if (this.isOscillating) {
      this.oscillationTime += dt * 2.2;
      this.gapY = this.baseGapY + Math.sin(this.oscillationTime) * 26;
    }
  }

  getTopPipeBottom() {
    return this.gapY - this.gapHeight / 2;
  }

  getBottomPipeTop() {
    return this.gapY + this.gapHeight / 2;
  }

  /**
   * Forgiving composite collision check against circular bird hitbox
   */
  checkCollision(birdX, birdY, birdRadius) {
    const topBottom = this.getTopPipeBottom();
    const bottomTop = this.getBottomPipeTop();

    // 3px inset for generous hitbox tolerance
    const inset = 3;
    const left = this.x + inset;
    const right = this.x + this.width - inset;

    // Check X intersection
    if (birdX + birdRadius > left && birdX - birdRadius < right) {
      // Check Y collision against Top Pipe or Bottom Pipe
      if (birdY - birdRadius < topBottom || birdY + birdRadius > bottomTop) {
        return true;
      }
    }
    return false;
  }

  draw(ctx, themeKey) {
    const theme = CONFIG.THEMES[themeKey] || CONFIG.THEMES.day;
    const topPipeBottom = this.getTopPipeBottom();
    const bottomPipeTop = this.getBottomPipeTop();
    const groundY = CONFIG.WORLD.HEIGHT - CONFIG.WORLD.GROUND_HEIGHT;

    // 1. Top Pipe (Facing down)
    this.drawSinglePipe(ctx, this.x, 0, this.width, topPipeBottom, true, theme);

    // 2. Bottom Pipe (Facing up)
    this.drawSinglePipe(ctx, this.x, bottomPipeTop, this.width, groundY - bottomPipeTop, false, theme);
  }

  drawSinglePipe(ctx, x, y, width, height, isTop, theme) {
    if (height <= 0) return;

    ctx.save();

    const capW = width + 6;
    const capH = Math.min(this.capHeight, height);
    const capX = x - 3;
    const capY = isTop ? y + height - capH : y;
    const bodyY = isTop ? y : y + capH;
    const bodyH = Math.max(0, height - capH);

    // --- Draw Main Pipe Body ---
    if (bodyH > 0) {
      // Body Base
      ctx.fillStyle = theme.pipeBody;
      ctx.fillRect(x, bodyY, width, bodyH);

      // Left Highlight Strip
      ctx.fillStyle = theme.pipeLight;
      ctx.fillRect(x + 4, bodyY, 6, bodyH);

      // Right Shadow Strip
      ctx.fillStyle = theme.pipeDark;
      ctx.fillRect(x + width - 9, bodyY, 9, bodyH);

      // Outer Stroke
      ctx.strokeStyle = theme.pipeOutline;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, bodyY, width, bodyH);
    }

    // --- Draw Pipe Cap Flange ---
    // Cap Base
    ctx.fillStyle = theme.pipeBody;
    ctx.fillRect(capX, capY, capW, capH);

    // Cap Left Highlight
    ctx.fillStyle = theme.pipeLight;
    ctx.fillRect(capX + 4, capY, 7, capH);

    // Cap Right Shadow
    ctx.fillStyle = theme.pipeDark;
    ctx.fillRect(capX + capW - 11, capY, 11, capH);

    // Cap Outer Stroke
    ctx.strokeStyle = theme.pipeOutline;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(capX, capY, capW, capH);

    // Inner lip accent line
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    const lipY = isTop ? capY + capH - 3 : capY + 3;
    ctx.fillRect(capX + 3, lipY, capW - 6, 2);

    ctx.restore();
  }
}

class PipeManager {
  constructor() {
    this.pipes = [];
    this.spawnTimer = 0;
    this.difficulty = 'normal';
    this.themeKey = 'day';
  }

  reset(difficulty = 'normal', themeKey = 'day') {
    this.pipes = [];
    this.spawnTimer = 0.5; // Quick initial spawn after ready
    this.difficulty = difficulty;
    this.themeKey = themeKey;
  }

  update(dt, speed, onScore) {
    const diff = CONFIG.DIFFICULTY[this.difficulty] || CONFIG.DIFFICULTY.normal;

    this.spawnTimer += dt;
    if (this.spawnTimer >= diff.pipeInterval) {
      this.spawnTimer = 0;
      this.spawnPipe(diff);
    }

    const birdX = CONFIG.BIRD.DEFAULT_X;

    for (let i = this.pipes.length - 1; i >= 0; i--) {
      const p = this.pipes[i];
      p.update(dt, speed);

      // Score Trigger Check
      if (!p.passed && p.x + p.width < birdX) {
        p.passed = true;
        if (onScore) onScore(p);
      }

      // Remove offscreen pipes
      if (p.x + p.width < -30) {
        this.pipes.splice(i, 1);
      }
    }
  }

  spawnPipe(diff) {
    const groundY = CONFIG.WORLD.HEIGHT - CONFIG.WORLD.GROUND_HEIGHT;
    const minTop = CONFIG.PIPE.MIN_TOP_PIPE;
    const maxBottom = groundY - CONFIG.PIPE.MIN_TOP_PIPE;
    const gapH = diff.pipeGap;

    // Calculate safe random gap center
    const minGapCenter = minTop + gapH / 2;
    const maxGapCenter = maxBottom - gapH / 2;
    const gapY = minGapCenter + Math.random() * (maxGapCenter - minGapCenter);

    const pipe = new Pipe(
      CONFIG.WORLD.WIDTH + 20,
      gapY,
      gapH,
      this.themeKey,
      diff.movingPipes
    );

    this.pipes.push(pipe);
  }

  checkCollision(birdX, birdY, birdRadius) {
    for (let i = 0; i < this.pipes.length; i++) {
      if (this.pipes[i].checkCollision(birdX, birdY, birdRadius)) {
        return true;
      }
    }
    return false;
  }

  draw(ctx, themeKey) {
    for (let i = 0; i < this.pipes.length; i++) {
      this.pipes[i].draw(ctx, themeKey);
    }
  }
}
