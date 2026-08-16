/**
 * Bird Entity
 * Physics integration, velocity-to-rotation interpolation, animated wing flaps,
 * and customizable vector/pixel sprites.
 */
class Bird {
  constructor() {
    this.x = CONFIG.BIRD.DEFAULT_X;
    this.y = 260;
    this.vy = 0;
    this.rotation = 0; // in degrees
    this.skinId = 'classic';

    // Idle hover animation state
    this.hoverTime = 0;

    // Wing flapping animation
    this.wingPhase = 0;
    this.wingSpeed = 12;

    // State flags
    this.isDead = false;
    this.hitGround = false;
  }

  reset() {
    this.x = CONFIG.BIRD.DEFAULT_X;
    this.y = 260;
    this.vy = 0;
    this.rotation = 0;
    this.hoverTime = 0;
    this.wingPhase = 0;
    this.isDead = false;
    this.hitGround = false;
  }

  setSkin(skinId) {
    this.skinId = skinId;
  }

  /**
   * Hover animation when on Menu / Ready Screen
   */
  updateIdle(dt) {
    this.hoverTime += dt * CONFIG.PHYSICS.HOVER_FREQUENCY;
    this.y = 260 + Math.sin(this.hoverTime) * CONFIG.PHYSICS.HOVER_AMPLITUDE;
    this.rotation = Math.sin(this.hoverTime * 0.8) * 3;
    this.wingPhase += dt * 8;
  }

  /**
   * Flap impulse
   */
  flap() {
    if (this.isDead) return;
    this.vy = CONFIG.PHYSICS.FLAP_IMPULSE;
    this.wingPhase = 0; // trigger immediate flap stroke
    window.soundEngine.playFlap();
  }

  /**
   * Physics update during active gameplay
   */
  update(dt) {
    if (this.hitGround) return;

    // Apply gravity
    this.vy += CONFIG.PHYSICS.GRAVITY * dt;
    this.vy = Math.min(this.vy, CONFIG.PHYSICS.MAX_FALL_SPEED);

    // Apply velocity to position
    this.y += this.vy * dt;

    // Smooth rotation calculation based on vertical velocity
    if (this.vy < 0) {
      // Rapid tilt upward on flap
      this.rotation -= CONFIG.PHYSICS.ROTATION_SPEED_UP * dt;
      this.rotation = Math.max(this.rotation, CONFIG.PHYSICS.MAX_ROTATION_UP);
    } else {
      // Gradual tilt downward on fall
      if (this.vy > 120) {
        this.rotation += CONFIG.PHYSICS.ROTATION_SPEED_DOWN * dt;
        this.rotation = Math.min(this.rotation, CONFIG.PHYSICS.MAX_ROTATION_DOWN);
      }
    }

    // Wing flapping animation (flap faster when rising)
    if (!this.isDead) {
      const flapRate = this.vy < 0 ? 18 : 8;
      this.wingPhase += dt * flapRate;
    }

    // Ground limit check
    const groundY = CONFIG.WORLD.HEIGHT - CONFIG.WORLD.GROUND_HEIGHT - CONFIG.BIRD.HITBOX_RADIUS;
    if (this.y >= groundY) {
      this.y = groundY;
      this.vy = 0;
      this.hitGround = true;
      this.rotation = CONFIG.PHYSICS.MAX_ROTATION_DOWN;
    }

    // Ceiling limit check
    if (this.y < CONFIG.BIRD.HITBOX_RADIUS + 2) {
      this.y = CONFIG.BIRD.HITBOX_RADIUS + 2;
      this.vy = 0;
    }
  }

  draw(ctx) {
    const skin = CONFIG.SKINS.find(s => s.id === this.skinId) || CONFIG.SKINS[0];

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);

    // Calculate dynamic wing displacement (-1 to 1)
    const wingY = Math.sin(this.wingPhase) * 4.5;

    // --- 1. Bird Main Body (Egg-like rounded geometry) ---
    ctx.fillStyle = skin.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body shading / 3D depth
    ctx.fillStyle = skin.bodyDark;
    ctx.beginPath();
    ctx.ellipse(0, 3, 14, 8, 0, 0.2, Math.PI * 0.85);
    ctx.fill();

    // White / Cream Belly
    ctx.fillStyle = skin.bellyColor;
    ctx.beginPath();
    ctx.ellipse(-2, 4, 9, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // --- 2. Big Animated Eye ---
    ctx.fillStyle = skin.eyeColor;
    ctx.beginPath();
    ctx.ellipse(7, -4, 6.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye Outline
    ctx.strokeStyle = skin.outlineColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Eye Pupil (Tracking movement or stunned X when dead)
    if (this.isDead) {
      // Stunned X eye
      ctx.strokeStyle = skin.pupilColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(5, -6); ctx.lineTo(9, -2);
      ctx.moveTo(9, -6); ctx.lineTo(5, -2);
      ctx.stroke();
    } else {
      ctx.fillStyle = skin.pupilColor;
      ctx.beginPath();
      ctx.arc(8.5, -4, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Eye White Highlight Sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7.5, -5.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- 3. Beak / Lips ---
    ctx.fillStyle = skin.beakColor;
    ctx.beginPath();
    ctx.moveTo(11, -1);
    ctx.lineTo(19, 2);
    ctx.lineTo(11, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = skin.outlineColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mouth divider line
    ctx.beginPath();
    ctx.moveTo(11, 2.5);
    ctx.lineTo(17, 2.5);
    ctx.stroke();

    // --- 4. Flapping Wing ---
    ctx.save();
    ctx.translate(-5, wingY);

    ctx.fillStyle = skin.wingColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.wingDark;
    ctx.beginPath();
    ctx.ellipse(-1, 1, 6.5, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = skin.outlineColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Outer Body Contour Line
    ctx.strokeStyle = skin.outlineColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
