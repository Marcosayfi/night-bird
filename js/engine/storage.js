/**
 * LocalStorage Persistence Manager
 * Handles high score, unlockables, difficulty, and statistics with fallback.
 */
class StorageManager {
  constructor() {
    this.storageKey = 'flappy_ultra_data_v1';
    this.memoryData = {
      highScore: 0,
      selectedSkin: 'classic',
      difficulty: 'normal',
      theme: 'night',
      isMuted: false,
      bgmEnabled: false,
      crtEnabled: false,
      stats: {
        gamesPlayed: 0,
        totalFlaps: 0,
        totalScore: 0,
        bestMedal: 'None'
      }
    };

    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        return Object.assign({}, this.memoryData, JSON.parse(raw));
      }
    } catch (e) {
      console.warn('LocalStorage unavailable, using session storage', e);
    }
    return Object.assign({}, this.memoryData);
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Failed to save to LocalStorage', e);
    }
  }

  get(key) {
    return this.data[key];
  }

  set(key, value) {
    this.data[key] = value;
    this.save();
  }

  getHighScore() {
    return this.data.highScore || 0;
  }

  setHighScore(score) {
    if (score > (this.data.highScore || 0)) {
      this.data.highScore = score;
      this.save();
      return true; // New record
    }
    return false;
  }

  recordGame(score, flaps, medal) {
    if (!this.data.stats) {
      this.data.stats = Object.assign({}, this.memoryData.stats);
    }
    const s = this.data.stats;
    s.gamesPlayed = (s.gamesPlayed || 0) + 1;
    s.totalFlaps = (s.totalFlaps || 0) + flaps;
    s.totalScore = (s.totalScore || 0) + score;

    // Update best medal
    const medalRanks = { 'None': 0, 'Bronze': 1, 'Silver': 2, 'Gold': 3, 'Platinum': 4 };
    const currentBestRank = medalRanks[s.bestMedal || 'None'] || 0;
    const newRank = medalRanks[medal || 'None'] || 0;
    if (newRank > currentBestRank) {
      s.bestMedal = medal;
    }

    this.setHighScore(score);
    this.save();
  }
}

window.storage = new StorageManager();
