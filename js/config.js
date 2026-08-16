/**
 * Game Configuration & Tuning Parameters
 */
const CONFIG = {
  // Virtual Canvas Dimension
  WORLD: {
    WIDTH: 360,
    HEIGHT: 640,
    GROUND_HEIGHT: 96,
  },

  // Physics constants (Delta time scaled in px/s)
  PHYSICS: {
    GRAVITY: 1120,
    FLAP_IMPULSE: -340,
    MAX_FALL_SPEED: 580,
    ROTATION_SPEED_DOWN: 340, // deg/s
    ROTATION_SPEED_UP: 700,   // deg/s
    MAX_ROTATION_UP: -24,     // deg
    MAX_ROTATION_DOWN: 85,    // deg
    HOVER_AMPLITUDE: 6,       // Idle oscillation
    HOVER_FREQUENCY: 3.5,
  },

  // Difficulty Settings
  DIFFICULTY: {
    easy: {
      pipeSpeed: 120,
      pipeGap: 145,
      pipeInterval: 2.0, // seconds
      movingPipes: false,
    },
    normal: {
      pipeSpeed: 145,
      pipeGap: 124,
      pipeInterval: 1.7,
      movingPipes: false,
    },
    hard: {
      pipeSpeed: 175,
      pipeGap: 110,
      pipeInterval: 1.45,
      movingPipes: true,
      oscillationAmplitude: 28,
      oscillationSpeed: 1.8,
    },
  },

  // Bird hitbox & rendering parameters
  BIRD: {
    WIDTH: 34,
    HEIGHT: 24,
    HITBOX_RADIUS: 10.5, // Forgiving circle hitbox
    DEFAULT_X: 95,
  },

  // Pipe generation parameters
  PIPE: {
    WIDTH: 54,
    CAP_HEIGHT: 24,
    MIN_TOP_PIPE: 60,
  },

  // Medals thresholds
  MEDALS: {
    BRONZE: 10,
    SILVER: 20,
    GOLD: 35,
    PLATINUM: 50,
  },

  // Bird Skins
  SKINS: [
    {
      id: 'classic',
      name: 'Classic Gold',
      bodyColor: '#facc15',
      bodyDark: '#ca8a04',
      wingColor: '#fef08a',
      wingDark: '#eab308',
      bellyColor: '#fef9c3',
      beakColor: '#f97316',
      eyeColor: '#ffffff',
      pupilColor: '#0f172a',
      outlineColor: '#543847',
      featherColor: '#fef08a'
    },
    {
      id: 'cyber',
      name: 'Cyber Neon',
      bodyColor: '#06b6d4',
      bodyDark: '#0891b2',
      wingColor: '#22d3ee',
      wingDark: '#06b6d4',
      bellyColor: '#cffafe',
      beakColor: '#f43f5e',
      eyeColor: '#a5f3fc',
      pupilColor: '#083344',
      outlineColor: '#0f172a',
      featherColor: '#22d3ee'
    },
    {
      id: 'phoenix',
      name: 'Crimson Phoenix',
      bodyColor: '#ef4444',
      bodyDark: '#b91c1c',
      wingColor: '#fb923c',
      wingDark: '#ea580c',
      bellyColor: '#ffedd5',
      beakColor: '#eab308',
      eyeColor: '#ffffff',
      pupilColor: '#450a0a',
      outlineColor: '#360c0c',
      featherColor: '#fb923c'
    },
    {
      id: 'midnight',
      name: 'Midnight Shadow',
      bodyColor: '#8b5cf6',
      bodyDark: '#6d28d9',
      wingColor: '#a78bfa',
      wingDark: '#7c3aed',
      bellyColor: '#ede9fe',
      beakColor: '#38bdf8',
      eyeColor: '#e0e7ff',
      pupilColor: '#1e1b4b',
      outlineColor: '#1e1b4b',
      featherColor: '#a78bfa'
    }
  ],

  // Background Theme Palettes
  THEMES: {
    day: {
      skyTop: '#4ec0ca',
      skyBottom: '#78d5dd',
      sunColor: '#fff59d',
      sunGlow: 'rgba(255, 245, 157, 0.3)',
      cloudColor: 'rgba(255, 255, 255, 0.85)',
      cityBack: '#83ccd2',
      cityFront: '#9de0e6',
      treeBack: '#65be5d',
      treeFront: '#73cc6b',
      pipeBody: '#73bf2e',
      pipeLight: '#8be539',
      pipeDark: '#558c22',
      pipeOutline: '#2e4c13',
      groundTop: '#ded895',
      groundBody: '#ddd894',
      groundGrass: '#73bf2e'
    },
    sunset: {
      skyTop: '#d946ef',
      skyBottom: '#f97316',
      sunColor: '#fef08a',
      sunGlow: 'rgba(254, 240, 138, 0.4)',
      cloudColor: 'rgba(254, 215, 170, 0.7)',
      cityBack: '#701a75',
      cityFront: '#9a3412',
      treeBack: '#9a3412',
      treeFront: '#c2410c',
      pipeBody: '#e11d48',
      pipeLight: '#fb7185',
      pipeDark: '#9f1239',
      pipeOutline: '#4c0519',
      groundTop: '#ea580c',
      groundBody: '#9a3412',
      groundGrass: '#fb923c'
    },
    night: {
      skyTop: '#090d16',
      skyBottom: '#1e1b4b',
      sunColor: '#e0e7ff',
      sunGlow: 'rgba(224, 231, 255, 0.25)',
      cloudColor: 'rgba(148, 163, 184, 0.35)',
      cityBack: '#1e1b4b',
      cityFront: '#312e81',
      treeBack: '#1e293b',
      treeFront: '#334155',
      pipeBody: '#0284c7',
      pipeLight: '#38bdf8',
      pipeDark: '#0369a1',
      pipeOutline: '#082f49',
      groundTop: '#334155',
      groundBody: '#1e293b',
      groundGrass: '#0284c7'
    }
  }
};
