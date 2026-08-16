/**
 * State Machine Manager
 * Controls game states: MENU, READY, PLAYING, PAUSED, GAME_OVER.
 */
const STATES = {
  MENU: 'MENU',
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER'
};

class StateMachine {
  constructor() {
    this.currentState = STATES.MENU;
    this.previousState = null;
    this.stateTimer = 0;
    this.listeners = [];
  }

  getState() {
    return this.currentState;
  }

  is(state) {
    return this.currentState === state;
  }

  transitionTo(newState) {
    if (this.currentState === newState) return;
    this.previousState = this.currentState;
    this.currentState = newState;
    this.stateTimer = 0;

    // Trigger state change callbacks
    this.listeners.forEach(cb => cb(this.currentState, this.previousState));
  }

  update(dt) {
    this.stateTimer += dt;
  }

  onStateChange(cb) {
    this.listeners.push(cb);
  }
}
