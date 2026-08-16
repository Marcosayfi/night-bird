/**
 * Multi-Platform Input System
 * Normalizes Keyboard, Pointer, Touch, and Mouse events.
 */
class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.isFlapRequested = false;
    this.isFlapHeld = false;
    this.pauseCallback = null;
    this.tapCallbacks = [];

    this.initListeners();
  }

  initListeners() {
    // 1. Keyboard Events
    window.addEventListener('keydown', (e) => {
      // Unlock Web Audio context on key interaction
      window.soundEngine.initContext();

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!e.repeat) {
          this.triggerFlap();
        }
        e.preventDefault();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.pauseCallback) this.pauseCallback();
        e.preventDefault();
      } else if (e.code === 'KeyM') {
        // Toggle sound via M key
        const soundBtn = document.getElementById('btn-sound');
        if (soundBtn) soundBtn.click();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.isFlapHeld = false;
      }
    });

    // 2. Pointer / Mouse / Touch Events on Canvas
    const handlePointerDown = (e) => {
      // Do not trigger flap if user clicked top UI buttons or modals
      if (e.target.closest('#top-bar') || e.target.closest('.modal-backdrop')) {
        return;
      }

      window.soundEngine.initContext();
      this.triggerFlap();
      e.preventDefault();
    };

    this.canvas.addEventListener('pointerdown', handlePointerDown, { passive: false });
    this.canvas.addEventListener('touchstart', (e) => {
      if (!e.target.closest('#top-bar') && !e.target.closest('.modal-backdrop')) {
        window.soundEngine.initContext();
      }
    }, { passive: true });
  }

  triggerFlap() {
    this.isFlapRequested = true;
    this.isFlapHeld = true;
    this.tapCallbacks.forEach(cb => cb());
  }

  /**
   * Consume flap input (single-frame impulse)
   */
  consumeFlap() {
    if (this.isFlapRequested) {
      this.isFlapRequested = false;
      return true;
    }
    return false;
  }

  onPause(cb) {
    this.pauseCallback = cb;
  }

  onTap(cb) {
    this.tapCallbacks.push(cb);
  }
}
