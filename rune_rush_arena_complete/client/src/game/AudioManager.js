export class AudioManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.context = null;
  }

  ensureContext() {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === "suspended") {
      this.context.resume();
    }
  }

  get master() {
    return this.saveManager.data.settings.masterVolume;
  }

  play(name) {
    if (this.saveManager.data.settings.reducedMotion && name === "wheel") return;
    this.ensureContext();
    const table = {
      click: [360, 0.04, "triangle", 0.08],
      join: [520, 0.08, "sine", 0.1],
      start: [180, 0.18, "sawtooth", 0.08],
      wheel: [720, 0.05, "square", 0.045],
      selected: [920, 0.18, "triangle", 0.11],
      rune: [760, 0.08, "sine", 0.12],
      golden: [420, 0.22, "triangle", 0.18],
      ability: [250, 0.16, "sawtooth", 0.12],
      ready: [640, 0.09, "sine", 0.08],
      dash: [160, 0.09, "square", 0.08],
      warning: [110, 0.18, "sawtooth", 0.09],
      roundEnd: [300, 0.3, "triangle", 0.12],
      victory: [523, 0.45, "sine", 0.16]
    };
    const [freq, duration, type, gain] = table[name] || table.click;
    this.tone(freq, duration, type, gain);
    if (name === "golden" || name === "victory") {
      setTimeout(() => this.tone(freq * 1.5, duration * 0.65, "sine", gain * 0.8), 80);
    }
  }

  tone(freq, duration, type, gain) {
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const amp = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.72), now + duration);
    amp.gain.setValueAtTime(gain * this.master, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(amp);
    amp.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }
}
