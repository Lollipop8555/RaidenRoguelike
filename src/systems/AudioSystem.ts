export type SfxName =
  | 'shoot'
  | 'hit'
  | 'explode'
  | 'pickup'
  | 'buy'
  | 'merge'
  | 'section'
  | 'boss'
  | 'hurt'
  | 'over'
  | 'crate';

/**
 * 程序化音效（WebAudio 合成，零资源）。
 * 必须在首次用户交互后 unlock()，否则移动端不会出声。
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;
  private lastShoot = 0;

  get soundOn(): boolean {
    return this.enabled;
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.45 : 0;
    if (on) this.unlock();
  }

  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.45 : 0;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
      this.master = null;
    }
  }

  private tone(
    freq: number,
    durMs: number,
    type: OscillatorType,
    gainValue: number,
    slideTo?: number,
    delayMs = 0,
  ): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const t0 = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + durMs / 1000);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.02);
  }

  private noise(durMs: number, gainValue: number, centerHz: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const len = Math.max(1, Math.floor((ctx.sampleRate * durMs) / 1000));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerHz;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }

  play(name: SfxName): void {
    if (!this.enabled || !this.ctx) return;
    switch (name) {
      case 'shoot': {
        const now = this.ctx.currentTime;
        if (now - this.lastShoot < 0.055) return;
        this.lastShoot = now;
        this.tone(900, 45, 'square', 0.05, 620);
        break;
      }
      case 'hit':
        this.tone(340, 40, 'triangle', 0.05, 240);
        break;
      case 'explode':
        this.noise(220, 0.32, 700);
        this.tone(130, 200, 'sine', 0.12, 60);
        break;
      case 'pickup':
        this.tone(1180, 55, 'sine', 0.06, 1560);
        break;
      case 'crate':
        this.tone(520, 70, 'square', 0.06, 880);
        this.tone(880, 90, 'sine', 0.05, 1320, 60);
        break;
      case 'buy':
        this.tone(600, 90, 'triangle', 0.08);
        this.tone(900, 120, 'triangle', 0.07, undefined, 80);
        break;
      case 'merge':
        this.tone(620, 260, 'sawtooth', 0.06, 1500);
        this.tone(1240, 200, 'sine', 0.05, 1860, 120);
        break;
      case 'section':
        this.tone(440, 140, 'triangle', 0.07);
        this.tone(660, 180, 'triangle', 0.07, undefined, 120);
        this.tone(880, 220, 'triangle', 0.06, undefined, 260);
        break;
      case 'boss':
        this.tone(90, 700, 'sawtooth', 0.1, 60);
        this.noise(400, 0.18, 240);
        break;
      case 'hurt':
        this.tone(240, 190, 'sawtooth', 0.1, 70);
        this.noise(120, 0.16, 500);
        break;
      case 'over':
        this.tone(320, 700, 'sine', 0.1, 80);
        this.tone(160, 900, 'triangle', 0.07, 60, 200);
        break;
      default:
        break;
    }
  }
}

export const audio = new AudioSystem();
