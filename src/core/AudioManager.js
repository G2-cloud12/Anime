export class AudioManager {
  constructor() {
    this.context = null;
    this.master = null;
    this.oscillators = [];
    this.enabled = false;
    this.volume = 0.35;
    this.world = 0;
  }

  async enable() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.context.destination);
      this.frequencies = [110, 164.81, 220].map((frequency, index) => {
        const oscillator = this.context.createOscillator();
        const gain = this.context.createGain();
        oscillator.type = index === 1 ? 'sine' : 'triangle';
        oscillator.frequency.value = frequency;
        gain.gain.value = index === 2 ? 0.12 : 0.2;
        oscillator.connect(gain);
        gain.connect(this.master);
        oscillator.start();
        this.oscillators.push(oscillator);
        return oscillator.frequency;
      });
    }
    await this.context.resume();
    this.enabled = true;
    this.setVolume(this.volume);
    this.setWorld(this.world);
    return true;
  }

  setWorld(index) {
    this.world = index;
    if (!this.context || !this.frequencies) return;
    const harmonies = [
      [110, 164.81, 220],
      [73.42, 146.83, 293.66],
      [130.81, 196, 261.63],
      [98, 146.83, 196],
    ];
    harmonies[index].forEach((frequency, voice) => {
      this.frequencies[voice].setTargetAtTime(frequency, this.context.currentTime, 0.8);
    });
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number(value)));
    if (this.master && this.context) {
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.setTargetAtTime(this.enabled ? this.volume * 0.09 : 0, this.context.currentTime, 0.35);
    }
  }

  async toggle() {
    if (this.enabled) {
      this.enabled = false;
      this.setVolume(this.volume);
      return false;
    }
    return this.enable();
  }

  dispose() {
    this.oscillators.forEach((oscillator) => oscillator.stop());
    this.context?.close();
  }
}
