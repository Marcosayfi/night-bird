/**
 * Parallax Background System
 * Multi-layer rendering for Sky, Sun/Moon, Clouds, Cityline, Foliage, and Ground.
 */
class Background {
  constructor() {
    this.themeKey = 'night';
    this.groundOffset = 0;
    this.cloudsOffset = 0;
    this.cityOffset = 0;
    this.treesOffset = 0;

    // Distinct vertical altitude bands (lanes) for clouds to avoid collision
    this.cloudLanes = [
      { yMin: 35, yMax: 65, minSpeed: 0.12, maxSpeed: 0.16 },
      { yMin: 85, yMax: 115, minSpeed: 0.15, maxSpeed: 0.20 },
      { yMin: 135, yMax: 175, minSpeed: 0.18, maxSpeed: 0.24 }
    ];

    // Clouds spawn staged from the right side with staggered spacing
    this.clouds = [];
    const baseW = CONFIG.WORLD.WIDTH;
    const initialOffsets = [baseW + 20, baseW + 160, baseW + 300];

    for (let i = 0; i < 3; i++) {
      this.clouds.push(this.createCloud(initialOffsets[i], i));
    }

    // One deterministic skyline tile. Repeated copies prevent visible regeneration seams.
    this.buildings = [
      { x: 0, w: 22, h: 70 },
      { x: 28, w: 18, h: 92 },
      { x: 52, w: 44, h: 122 },
      { x: 104, w: 24, h: 76 },
      { x: 136, w: 36, h: 88 },
      { x: 182, w: 50, h: 126 },
      { x: 242, w: 28, h: 84 },
      { x: 278, w: 34, h: 98 },
      { x: 322, w: 30, h: 72 }
    ];
  }

  createCloud(startX, laneIndex) {
    const lane = this.cloudLanes[laneIndex % this.cloudLanes.length];
    const width = 75 + Math.random() * 45;
    const height = 28 + Math.random() * 12;
    const y = lane.yMin + Math.random() * (lane.yMax - lane.yMin);
    const speed = lane.minSpeed + Math.random() * (lane.maxSpeed - lane.minSpeed);

    return {
      x: startX,
      y: y,
      width: width,
      height: height,
      speed: speed,
      laneIndex: laneIndex
    };
  }

  setTheme(themeKey) {
    if (CONFIG.THEMES[themeKey]) {
      this.themeKey = themeKey;
    }
  }

  update(dt, speed = 145, isMoving = true) {
    if (!isMoving) return;

    // Parallax speed layers
    this.groundOffset = (this.groundOffset + speed * dt) % 24;
    this.treesOffset = (this.treesOffset + speed * 0.55 * dt) % CONFIG.WORLD.WIDTH;
    this.cityOffset = (this.cityOffset + speed * 0.22 * dt) % CONFIG.WORLD.WIDTH;

    // Drift clouds from right to left
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x -= speed * c.speed * dt;

      // When cloud fully passes off the left edge, respawn cleanly from the right
      if (c.x + c.width < -10) {
        // Find rightmost cloud X to maintain healthy gap
        let maxX = CONFIG.WORLD.WIDTH;
        for (let j = 0; j < this.clouds.length; j++) {
          if (this.clouds[j].x > maxX) {
            maxX = this.clouds[j].x;
          }
        }
        const newCloud = this.createCloud(maxX + 90 + Math.random() * 70, c.laneIndex);
        this.clouds[i] = newCloud;
      }
    }
  }

  draw(ctx) {
    const theme = CONFIG.THEMES[this.themeKey] || CONFIG.THEMES.day;
    const w = CONFIG.WORLD.WIDTH;
    const h = CONFIG.WORLD.HEIGHT;
    const groundY = h - CONFIG.WORLD.GROUND_HEIGHT;

    // 1. Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, groundY);

    // 2. Sun / Moon with Radial Glow
    ctx.save();
    const celestialX = this.themeKey === 'night' ? w - 70 : 65;
    const celestialY = this.themeKey === 'night' ? 90 : 80;
    const celestialR = this.themeKey === 'night' ? 22 : 28;

    const sunGlow = ctx.createRadialGradient(celestialX, celestialY, celestialR * 0.5, celestialX, celestialY, celestialR * 2.5);
    sunGlow.addColorStop(0, theme.sunGlow);
    sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(celestialX, celestialY, celestialR * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.sunColor;
    ctx.beginPath();
    ctx.arc(celestialX, celestialY, celestialR, 0, Math.PI * 2);
    ctx.fill();

    // Night Moon Craters
    if (this.themeKey === 'night') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.arc(celestialX - 5, celestialY - 4, 4, 0, Math.PI * 2);
      ctx.arc(celestialX + 6, celestialY + 5, 6, 0, Math.PI * 2);
      ctx.arc(celestialX + 8, celestialY - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Fluffy Pixel Clouds
    ctx.fillStyle = theme.cloudColor;
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      // Only render clouds that are within or entering view
      if (c.x < w + 50 && c.x + c.width > -20) {
        this.drawPuffyCloud(ctx, c.x, c.y, c.width, c.height);
      }
    }

    // 4. Distant City Skyline (Seamless static tiled layout)
    ctx.save();
    ctx.fillStyle = theme.cityBack;
    ctx.translate(-this.cityOffset, 0);

    for (let pass = 0; pass < 3; pass++) {
      const shiftX = pass * w;
      for (let i = 0; i < this.buildings.length; i++) {
        const b = this.buildings[i];
        const bx = b.x + shiftX;
        if (bx < w + 60 && bx + b.w > -60) {
          ctx.fillRect(bx, groundY - b.h, b.w, b.h);

          // Fixed window patterns anchored to building origin
          if (this.themeKey === 'night') {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
            for (let wy = groundY - b.h + 8; wy < groundY - 10; wy += 12) {
              for (let col = 0; col < Math.floor((b.w - 8) / 8); col++) {
                const wx = bx + 5 + col * 8;
                // Deterministic lit-window hash based on building index & grid pos
                if ((i * 7 + col * 3 + Math.floor(wy / 12)) % 3 !== 0) {
                  ctx.fillRect(wx, wy, 3, 5);
                }
              }
            }
            ctx.fillStyle = theme.cityBack;
          }
        }
      }
    }
    ctx.restore();

    // 5. Trees & Foliage Hills Layer
    ctx.save();
    ctx.fillStyle = theme.treeBack;
    ctx.translate(-this.treesOffset, 0);
    for (let pass = 0; pass < 2; pass++) {
      const shiftX = pass * w;
      ctx.beginPath();
      ctx.moveTo(shiftX, groundY);
      for (let tx = 0; tx <= w; tx += 30) {
        const hTree = 24 + Math.sin((tx + shiftX) * 0.04) * 12;
        ctx.arc(shiftX + tx + 15, groundY - 8, hTree, Math.PI, 0);
      }
      ctx.lineTo(shiftX + w, groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 6. Ground Platform
    this.drawGround(ctx, theme, w, h, groundY);
  }

  drawPuffyCloud(ctx, x, y, width, height) {
    const r = height * 0.42;
    const cy = y + height - r;

    // Draw base capsule body to ensure solid interior
    ctx.beginPath();
    ctx.roundRect(x, cy - r, width, r * 2, r);
    ctx.fill();

    // Draw solid overlapping puffs across the top and sides
    const puffs = [
      { rx: x + r * 0.9, ry: cy, radius: r },
      { rx: x + width * 0.32, ry: cy - r * 0.45, radius: r * 1.15 },
      { rx: x + width * 0.62, ry: cy - r * 0.55, radius: r * 1.3 },
      { rx: x + width - r * 0.9, ry: cy, radius: r * 0.95 }
    ];

    for (let i = 0; i < puffs.length; i++) {
      ctx.beginPath();
      ctx.arc(puffs[i].rx, puffs[i].ry, puffs[i].radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawGround(ctx, theme, w, h, groundY) {
    // Ground base soil
    ctx.fillStyle = theme.groundBody;
    ctx.fillRect(0, groundY, w, h - groundY);

    // Lush top grass border
    ctx.fillStyle = theme.groundGrass;
    ctx.fillRect(0, groundY, w, 14);

    // Dark outline below grass
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, groundY + 12, w, 2);

    // Moving diagonal stripes pattern for high-speed sensation
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, groundY + 14, w, 16);
    ctx.clip();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    const stripeW = 12;
    for (let x = -24; x < w + 24; x += stripeW * 2) {
      const px = x - this.groundOffset;
      ctx.beginPath();
      ctx.moveTo(px, groundY + 14);
      ctx.lineTo(px + stripeW, groundY + 14);
      ctx.lineTo(px + stripeW - 8, groundY + 30);
      ctx.lineTo(px - 8, groundY + 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
