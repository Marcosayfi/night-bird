/**
 * Retina DPI Canvas Renderer & Screen Effects
 * Handles device pixel ratio scaling, camera trauma/shake, and screen flash FX.
 */
class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.virtualWidth = CONFIG.WORLD.WIDTH;
    this.virtualHeight = CONFIG.WORLD.HEIGHT;
    this.scale = 1;
    this.dpr = 1;

    // Camera Trauma / Shake State
    this.trauma = 0; // 0.0 -> 1.0
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.shakeAngle = 0;

    // Hit Flash Effect (Whiteout flash on collision)
    this.flashOpacity = 0;

    this.setupResizeHandler();
    this.resize();
  }

  setupResizeHandler() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 100));
  }

  resize() {
    const wrapper = this.canvas.parentElement;
    const rect = wrapper.getBoundingClientRect();

    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.scale = Math.min(
      rect.width / this.virtualWidth,
      rect.height / this.virtualHeight
    );

    // Physical pixel resolution
    this.canvas.width = Math.round(this.virtualWidth * this.scale * this.dpr);
    this.canvas.height = Math.round(this.virtualHeight * this.scale * this.dpr);

    // CSS display size
    this.canvas.style.width = `${this.virtualWidth * this.scale}px`;
    this.canvas.style.height = `${this.virtualHeight * this.scale}px`;

    // Disable antialiasing for crisp pixel art edges
    this.ctx.imageSmoothingEnabled = false;
  }

  /**
   * Add camera trauma for dynamic shake (0.0 to 1.0)
   */
  addTrauma(amount) {
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  /**
   * Trigger screen flash
   */
  flash(intensity = 0.85) {
    this.flashOpacity = intensity;
  }

  update(dt) {
    // Decay trauma over time
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 2.2);

      // Nonlinear shake: Shake = Trauma^2
      const shakeMagnitude = this.trauma * this.trauma;
      const maxOffset = 18;
      const maxAngle = 0.06; // radians

      this.shakeOffsetX = (Math.random() * 2 - 1) * maxOffset * shakeMagnitude;
      this.shakeOffsetY = (Math.random() * 2 - 1) * maxOffset * shakeMagnitude;
      this.shakeAngle = (Math.random() * 2 - 1) * maxAngle * shakeMagnitude;
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.shakeAngle = 0;
    }

    // Decay flash opacity
    if (this.flashOpacity > 0) {
      this.flashOpacity = Math.max(0, this.flashOpacity - dt * 4.5);
    }
  }

  /**
   * Begin frame rendering pass with Retina & Camera transforms
   */
  beginFrame() {
    this.ctx.save();

    // Scale to match DPR and virtual world coordinates
    this.ctx.scale(this.scale * this.dpr, this.scale * this.dpr);

    // Apply Camera Shake & Trauma
    if (this.trauma > 0) {
      this.ctx.translate(this.virtualWidth / 2, this.virtualHeight / 2);
      this.ctx.rotate(this.shakeAngle);
      this.ctx.translate(-this.virtualWidth / 2 + this.shakeOffsetX, -this.virtualHeight / 2 + this.shakeOffsetY);
    }
  }

  /**
   * End frame pass and draw post-processing overlay (flash)
   */
  endFrame() {
    // Draw screen flash if active
    if (this.flashOpacity > 0.01) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${this.flashOpacity})`;
      this.ctx.fillRect(0, 0, this.virtualWidth, this.virtualHeight);
    }

    this.ctx.restore();
  }
}
