/**
 * Object-Pooled Particle System
 * Supports feather puffs, score sparkles, impact sparks, and ground dust.
 */
class Particle {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 3;
    this.color = '#ffffff';
    this.alpha = 1;
    this.decay = 1.5;
    this.gravity = 0;
    this.type = 'feather'; // 'feather' | 'sparkle' | 'spark' | 'dust'
    this.rotation = 0;
    this.vRot = 0;
  }

  init(x, y, vx, vy, size, color, decay, gravity, type = 'feather') {
    this.active = true;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.alpha = 1.0;
    this.decay = decay;
    this.gravity = gravity;
    this.type = type;
    this.rotation = Math.random() * Math.PI * 2;
    this.vRot = (Math.random() - 0.5) * 8;
  }

  update(dt) {
    if (!this.active) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.rotation += this.vRot * dt;
    this.alpha -= this.decay * dt;

    if (this.alpha <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    if (this.type === 'feather') {
      // Oval feather shape
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.size, this.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'sparkle') {
      // 4-Point Star sparkle
      ctx.fillStyle = this.color;
      const s = this.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.25, -s * 0.25);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.25, s * 0.25);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.25, s * 0.25);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.25, -s * 0.25);
      ctx.closePath();
      ctx.fill();
    } else if (this.type === 'spark') {
      // High-energy shard
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    } else if (this.type === 'dust') {
      // Soft round dust puff
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

class ParticleSystem {
  constructor(maxParticles = 250) {
    this.pool = [];
    for (let i = 0; i < maxParticles; i++) {
      this.pool.push(new Particle());
    }
  }

  getAvailableParticle() {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    return null;
  }

  /**
   * Emit feather particles behind bird upon flapping
   */
  emitFlapFeathers(x, y, featherColor = '#fef08a') {
    const count = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const p = this.getAvailableParticle();
      if (!p) break;
      const vx = -40 - Math.random() * 50;
      const vy = 20 + Math.random() * 40;
      p.init(x - 12, y + 4, vx, vy, 4 + Math.random() * 2, featherColor, 1.8 + Math.random() * 0.5, 60, 'feather');
    }
  }

  /**
   * Emit burst of golden stars when passing a pipe
   */
  emitScoreSparkles(x, y) {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const p = this.getAvailableParticle();
      if (!p) break;
      const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.4 - 0.2);
      const speed = 70 + Math.random() * 90;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      p.init(x, y, vx, vy, 5 + Math.random() * 3, '#fde047', 1.6 + Math.random() * 0.5, 120, 'sparkle');
    }
  }

  /**
   * Emit impact debris burst on collision
   */
  emitImpactSparks(x, y) {
    const count = 22;
    for (let i = 0; i < count; i++) {
      const p = this.getAvailableParticle();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 160;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const colors = ['#f87171', '#fbbf24', '#fde047', '#ffffff'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      p.init(x, y, vx, vy, 3 + Math.random() * 3, color, 2.2 + Math.random() * 0.8, 380, 'spark');
    }
  }

  /**
   * Emit dust puff upon hitting the ground
   */
  emitGroundDust(x, y) {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const p = this.getAvailableParticle();
      if (!p) break;
      const vx = (Math.random() - 0.5) * 120;
      const vy = -30 - Math.random() * 50;
      p.init(x, y, vx, vy, 4 + Math.random() * 4, 'rgba(222, 216, 149, 0.8)', 2.0, 40, 'dust');
    }
  }

  update(dt) {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].update(dt);
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].draw(ctx);
      }
    }
  }

  clear() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }
}
