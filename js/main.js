/**
 * Main Game Lifecycle & Controller
 * Orchestrates fixed-timestep delta loop, input handling, entity updates, and DOM HUD synchronization.
 */
class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager(this.canvas);
    this.state = new StateMachine();
    this.hud = new HUD();

    // Game Entities
    this.background = new Background();
    this.pipeManager = new PipeManager();
    this.bird = new Bird();
    this.particles = new ParticleSystem(300);

    // Gameplay Score & Counters
    this.score = 0;
    this.highScore = window.storage.getHighScore();
    this.currentFlaps = 0;
    this.isNewRecord = false;
    this.animatedScore = 0;

    // Fixed timestep accumulator
    this.lastTime = 0;
    this.accumulatedTime = 0;
    this.fixedDt = 1 / 60; // 60 updates per second

    // Settings
    this.difficulty = window.storage.get('difficulty') || 'normal';
    this.selectedSkin = window.storage.get('selectedSkin') || 'classic';
    this.themeSetting = window.storage.get('theme') || 'night';
    this.currentThemeKey = 'night';

    this.init();
  }

  init() {
    // 1. Apply persisted audio & visual settings
    const isMuted = window.storage.get('isMuted') || false;
    window.soundEngine.setMuted(isMuted);
    this.updateSoundIcon(isMuted);

    const bgmEnabled = window.storage.get('bgmEnabled') || false;
    window.soundEngine.setBgmEnabled(bgmEnabled);
    this.updateBgmButton(bgmEnabled);

    const crtEnabled = window.storage.get('crtEnabled') || false;
    this.setCrtScanlines(crtEnabled);

    this.resolveTheme();
    this.bird.setSkin(this.selectedSkin);

    // 2. Setup DOM Events & Button Bindings
    this.setupUIBindings();

    // 3. Register State Machine Hooks
    this.state.onStateChange((newState, oldState) => this.handleStateChange(newState, oldState));

    // 4. Setup Input Actions
    this.input.onPause(() => this.togglePause());

    this.input.onTap(() => {
      if (this.state.is(STATES.PAUSED)) {
        this.state.transitionTo(STATES.PLAYING);
      } else if (this.state.is(STATES.MENU)) {
        this.state.transitionTo(STATES.READY);
      } else if (this.state.is(STATES.READY)) {
        this.state.transitionTo(STATES.PLAYING);
        this.bird.flap();
        this.currentFlaps++;
        this.particles.emitFlapFeathers(this.bird.x, this.bird.y);
      } else if (this.state.is(STATES.GAME_OVER) && this.state.stateTimer > 0.45) {
        this.state.transitionTo(STATES.READY);
      }
    });

    // 5. Skin key shortcuts (1-4)
    window.addEventListener('keydown', (e) => {
      if (this.state.is(STATES.MENU) || this.state.is(STATES.READY)) {
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= CONFIG.SKINS.length) {
          const skin = CONFIG.SKINS[num - 1];
          this.setSkin(skin.id);
        }
      }
    });

    // 6. Start Main Animation Loop
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  resolveTheme() {
    if (this.themeSetting === 'auto') {
      const themes = ['day', 'sunset', 'night'];
      // Deterministic theme rotation based on hour or random per session
      const hour = new Date().getHours();
      if (hour >= 6 && hour < 17) {
        this.currentThemeKey = 'day';
      } else if (hour >= 17 && hour < 20) {
        this.currentThemeKey = 'sunset';
      } else {
        this.currentThemeKey = 'night';
      }
    } else {
      this.currentThemeKey = this.themeSetting;
    }
    this.background.setTheme(this.currentThemeKey);
  }

  setSkin(skinId) {
    this.selectedSkin = skinId;
    this.bird.setSkin(skinId);
    window.storage.set('selectedSkin', skinId);
  }

  setDifficulty(diff) {
    this.difficulty = diff;
    window.storage.set('difficulty', diff);
  }

  togglePause() {
    if (this.state.is(STATES.PLAYING)) {
      this.state.transitionTo(STATES.PAUSED);
    } else if (this.state.is(STATES.PAUSED)) {
      this.state.transitionTo(STATES.PLAYING);
    }
  }

  handleStateChange(newState, oldState) {
    const liveScoreEl = document.getElementById('live-score-display');
    const pauseBtn = document.getElementById('btn-pause');
    const pauseModal = document.getElementById('pause-modal');

    if (newState === STATES.READY) {
      this.score = 0;
      this.animatedScore = 0;
      this.currentFlaps = 0;
      this.isNewRecord = false;
      this.highScore = window.storage.getHighScore();
      this.resolveTheme();
      this.bird.reset();
      this.pipeManager.reset(this.difficulty, this.currentThemeKey);
      this.particles.clear();
      liveScoreEl.classList.remove('hidden');
      document.getElementById('live-score-num').innerText = '0';
      pauseBtn.classList.remove('hidden');
      pauseModal.classList.add('hidden');
    } else if (newState === STATES.PLAYING) {
      liveScoreEl.classList.remove('hidden');
      pauseBtn.classList.remove('hidden');
      pauseModal.classList.add('hidden');
    } else if (newState === STATES.PAUSED) {
      pauseModal.classList.remove('hidden');
    } else if (newState === STATES.GAME_OVER) {
      liveScoreEl.classList.add('hidden');
      pauseBtn.classList.add('hidden');
      pauseModal.classList.add('hidden');

      // Record high score & stats
      this.isNewRecord = window.storage.setHighScore(this.score);
      window.storage.recordGame(this.score, this.currentFlaps, 'None');
      this.highScore = window.storage.getHighScore();
    } else if (newState === STATES.MENU) {
      liveScoreEl.classList.add('hidden');
      pauseBtn.classList.add('hidden');
      pauseModal.classList.add('hidden');
      this.bird.reset();
      this.pipeManager.reset(this.difficulty, this.currentThemeKey);
    }
  }

  /**
   * Main game loop with fixed-timestep physics accumulation
   */
  loop(currentTime) {
    const elapsedSeconds = Math.min((currentTime - this.lastTime) / 1000, 0.1); // Clamp to prevent spiral
    this.lastTime = currentTime;

    this.accumulatedTime += elapsedSeconds;

    // Fixed physics updates
    while (this.accumulatedTime >= this.fixedDt) {
      this.update(this.fixedDt);
      this.accumulatedTime -= this.fixedDt;
    }

    // Render frame
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    this.state.update(dt);
    this.renderer.update(dt);
    this.particles.update(dt);

    const diff = CONFIG.DIFFICULTY[this.difficulty] || CONFIG.DIFFICULTY.normal;
    const currentSpeed = diff.pipeSpeed;

    if (this.state.is(STATES.MENU)) {
      this.bird.updateIdle(dt);
      this.background.update(dt, currentSpeed * 0.5, true);
    } else if (this.state.is(STATES.READY)) {
      this.bird.updateIdle(dt);
      this.background.update(dt, currentSpeed * 0.7, true);
    } else if (this.state.is(STATES.PLAYING)) {
      // 1. Handle Bird Flap Input
      if (this.input.consumeFlap()) {
        this.bird.flap();
        this.currentFlaps++;
        const skin = CONFIG.SKINS.find(s => s.id === this.selectedSkin);
        this.particles.emitFlapFeathers(this.bird.x, this.bird.y, skin ? skin.featherColor : '#fef08a');
      }

      // 2. Physics & World Movement
      this.bird.update(dt);
      this.background.update(dt, currentSpeed, true);

      // 3. Pipe Updates & Scoring
      this.pipeManager.update(dt, currentSpeed, (pipe) => {
        this.score++;
        document.getElementById('live-score-num').innerText = `${this.score}`;
        window.soundEngine.playScore();
        this.particles.emitScoreSparkles(this.bird.x + 10, this.bird.y);
      });

      // 4. Collision Detection
      const birdRadius = CONFIG.BIRD.HITBOX_RADIUS;
      const hitPipe = this.pipeManager.checkCollision(this.bird.x, this.bird.y, birdRadius);
      const hitGround = this.bird.hitGround;

      if (hitPipe || hitGround) {
        this.triggerGameOver(hitPipe);
      }
    } else if (this.state.is(STATES.GAME_OVER)) {
      // Bird drops to ground
      this.bird.update(dt);

      // Score counter animation interpolation
      if (this.animatedScore < this.score) {
        this.animatedScore = Math.min(this.score, this.animatedScore + dt * Math.max(12, this.score * 1.5));
      }
    }
  }

  triggerGameOver(hitPipe) {
    this.bird.isDead = true;
    this.renderer.addTrauma(0.85);
    this.renderer.flash(0.7);

    window.soundEngine.playHit();
    setTimeout(() => window.soundEngine.playDie(), 120);

    this.particles.emitImpactSparks(this.bird.x, this.bird.y);
    if (this.bird.hitGround) {
      this.particles.emitGroundDust(this.bird.x, CONFIG.WORLD.HEIGHT - CONFIG.WORLD.GROUND_HEIGHT);
    }

    this.state.transitionTo(STATES.GAME_OVER);
  }

  render() {
    this.renderer.beginFrame();
    const ctx = this.renderer.ctx;

    // 1. Draw Parallax Background
    this.background.draw(ctx);

    // 2. Draw Pipes
    this.pipeManager.draw(ctx, this.currentThemeKey);

    // 3. Draw Particles (Feathers / Sparkles)
    this.particles.draw(ctx);

    // 4. Draw Bird
    this.bird.draw(ctx);

    // 5. Draw State-Specific Graphical UI
    if (this.state.is(STATES.MENU)) {
      this.hud.drawMenu(ctx, this.selectedSkin, this.difficulty);
    } else if (this.state.is(STATES.READY)) {
      this.hud.drawReady(ctx);
    } else if (this.state.is(STATES.GAME_OVER)) {
      this.hud.drawGameOver(
        ctx,
        this.animatedScore,
        this.highScore,
        this.isNewRecord,
        this.state.stateTimer
      );
    }

    this.renderer.endFrame();
  }

  updateSoundIcon(muted) {
    const onIcon = document.getElementById('icon-sound-on');
    const offIcon = document.getElementById('icon-sound-off');
    if (muted) {
      onIcon.classList.add('hidden');
      offIcon.classList.remove('hidden');
    } else {
      onIcon.classList.remove('hidden');
      offIcon.classList.add('hidden');
    }
  }

  updateBgmButton(enabled) {
    const btn = document.getElementById('btn-toggle-bgm');
    if (btn) {
      btn.innerText = enabled ? 'ON' : 'OFF';
      btn.classList.toggle('on', enabled);
    }
  }

  setCrtScanlines(enabled) {
    const overlay = document.getElementById('crt-overlay');
    if (overlay) {
      overlay.classList.toggle('active', enabled);
    }
    const btn = document.getElementById('btn-toggle-crt');
    if (btn) {
      btn.innerText = enabled ? 'ON' : 'OFF';
      btn.classList.toggle('on', enabled);
    }
  }

  setupUIBindings() {
    // 1. Sound Button
    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', (e) => {
      e.stopPropagation();
      window.soundEngine.initContext();
      const current = window.soundEngine.isMuted;
      window.soundEngine.setMuted(!current);
      window.storage.set('isMuted', !current);
      this.updateSoundIcon(!current);
    });

    // 2. Pause Button
    const btnPause = document.getElementById('btn-pause');
    btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePause();
    });

    // 3. Pause Modal Buttons
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.state.transitionTo(STATES.PLAYING);
    });
    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      this.state.transitionTo(STATES.READY);
    });
    document.getElementById('btn-menu-pause').addEventListener('click', () => {
      this.state.transitionTo(STATES.MENU);
    });

    // 4. Settings Modal
    const settingsModal = document.getElementById('settings-modal');
    document.getElementById('btn-settings').addEventListener('click', (e) => {
      e.stopPropagation();
      settingsModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      settingsModal.classList.add('hidden');
    });

    // 5. Statistics Modal
    const statsModal = document.getElementById('stats-modal');
    document.getElementById('btn-stats-open').addEventListener('click', (e) => {
      e.stopPropagation();
      this.populateStatsModal();
      statsModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-stats').addEventListener('click', () => {
      statsModal.classList.add('hidden');
    });

    // Difficulty segment buttons
    const diffButtons = document.querySelectorAll('#difficulty-control .seg-btn');
    diffButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === this.difficulty);
      btn.addEventListener('click', () => {
        diffButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.setDifficulty(btn.dataset.diff);
      });
    });

    // Theme segment buttons
    const themeButtons = document.querySelectorAll('#theme-control .seg-btn');
    themeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === this.themeSetting);
      btn.addEventListener('click', () => {
        themeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.themeSetting = btn.dataset.theme;
        window.storage.set('theme', this.themeSetting);
        this.resolveTheme();
      });
    });

    // BGM toggle switch
    const btnBgm = document.getElementById('btn-toggle-bgm');
    btnBgm.addEventListener('click', () => {
      window.soundEngine.initContext();
      const current = window.soundEngine.bgmEnabled;
      window.soundEngine.setBgmEnabled(!current);
      window.storage.set('bgmEnabled', !current);
      this.updateBgmButton(!current);
    });

    // CRT scanline toggle switch
    const btnCrt = document.getElementById('btn-toggle-crt');
    btnCrt.addEventListener('click', () => {
      const current = document.getElementById('crt-overlay').classList.contains('active');
      this.setCrtScanlines(!current);
      window.storage.set('crtEnabled', !current);
    });
  }

  populateStatsModal() {
    const stats = window.storage.get('stats') || {};
    const highScore = window.storage.getHighScore();
    const games = stats.gamesPlayed || 0;
    const flaps = stats.totalFlaps || 0;
    const totalScore = stats.totalScore || 0;
    const avg = games > 0 ? (totalScore / games).toFixed(1) : '0.0';

    document.getElementById('stat-high-score').innerText = `${highScore}`;
    document.getElementById('stat-games-played').innerText = `${games}`;
    document.getElementById('stat-total-flaps').innerText = `${flaps}`;
    document.getElementById('stat-total-score').innerText = `${totalScore}`;
    document.getElementById('stat-avg-score').innerText = `${avg}`;
  }
}

// Instantiate game on DOM ready
window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});
