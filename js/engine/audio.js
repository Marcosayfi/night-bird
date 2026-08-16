/**
 * Procedural Web Audio API Sound Synthesizer
 * Generates all arcade sound effects and 8-bit BGM in real-time.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
    this.bgmEnabled = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.isUnlocked = false;

    // Base tempo for 8-bit chip music (BPM)
    this.bgmTempo = 136;
  }

  /**
   * Unlock Web Audio API on first user gesture
   */
  initContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.35, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this.isUnlocked = true;
    } catch (e) {
      console.warn('Web Audio API not supported', e);
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.35, this.ctx.currentTime);
    }
    if (muted && this.bgmTimer) {
      this.stopBGM();
    } else if (!muted && this.bgmEnabled && !this.bgmTimer) {
      this.startBGM();
    }
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = enabled;
    if (enabled && !this.isMuted) {
      this.startBGM();
    } else {
      this.stopBGM();
    }
  }

  /**
   * Flap Sound: Fast upward pitch glide
   */
  playFlap() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    // Frequency sweep: 300Hz -> 750Hz
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);

    // Gain envelope: fast attack, quick decay
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Score Sound: Melodic high two-tone chime
   */
  playScore() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // First tone (C6)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(1046.5, now); // C6
    gain1.gain.setValueAtTime(0.35, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.2);

    // Second tone (E6)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1318.5, now + 0.08); // E6
    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.setValueAtTime(0.4, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.3);
  }

  /**
   * Hit / Collision Sound: White noise burst + low crunch
   */
  playHit() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. White Noise Buffer for punch
    const bufferSize = this.ctx.sampleRate * 0.12;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 800;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + 0.12);

    // 2. Low Frequency impact thump
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Fall / Die Sound: Downward sliding tone
   */
  playDie() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(450, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.35);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.linearRampToValueAtTime(300, now + 0.35);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.38);
  }

  /**
   * Medal Fanfare: Upward major arpeggio
   */
  playMedal() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const noteTime = now + (i * 0.08);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.001, noteTime);
      gain.gain.linearRampToValueAtTime(0.3, noteTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(noteTime);
      osc.stop(noteTime + 0.26);
    });
  }

  /**
   * 8-Bit Chiptune Background Music Loop
   */
  startBGM() {
    if (this.bgmTimer || !this.ctx || this.isMuted) return;

    // Fun upbeat 16-step retro progression (frequencies in Hz)
    const melody = [
      659.25, 0, 659.25, 0, 659.25, 0, 523.25, 659.25,
      783.99, 0, 0, 0, 392.00, 0, 0, 0,
      523.25, 0, 0, 392.00, 0, 0, 329.63, 0,
      440.00, 0, 493.88, 0, 466.16, 440.00, 0, 0
    ];

    const bass = [
      130.81, 130.81, 164.81, 164.81, 196.00, 196.00, 130.81, 130.81,
      174.61, 174.61, 196.00, 196.00, 130.81, 130.81, 196.00, 196.00,
      130.81, 130.81, 164.81, 164.81, 196.00, 196.00, 130.81, 130.81,
      174.61, 174.61, 196.00, 196.00, 130.81, 130.81, 196.00, 196.00
    ];

    const stepDuration = (60 / this.bgmTempo) / 2; // sixteenth notes

    const tick = () => {
      if (!this.bgmEnabled || this.isMuted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % melody.length;
      const freqLead = melody[idx];
      const freqBass = bass[idx];

      // Play lead note
      if (freqLead > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'pulse' in osc ? 'pulse' : 'square';
        osc.frequency.setValueAtTime(freqLead, now);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + stepDuration * 0.9);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + stepDuration * 0.92);
      }

      // Play bass note
      if (freqBass > 0) {
        const oscBass = this.ctx.createOscillator();
        const gainBass = this.ctx.createGain();
        oscBass.type = 'triangle';
        oscBass.frequency.setValueAtTime(freqBass, now);

        gainBass.gain.setValueAtTime(0.09, now);
        gainBass.gain.exponentialRampToValueAtTime(0.001, now + stepDuration * 0.85);

        oscBass.connect(gainBass);
        gainBass.connect(this.masterGain);
        oscBass.start(now);
        oscBass.stop(now + stepDuration * 0.88);
      }

      this.bgmStep++;
      this.bgmTimer = setTimeout(tick, stepDuration * 1000);
    };

    tick();
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

// Global Sound Singleton instance
window.soundEngine = new SoundEngine();
