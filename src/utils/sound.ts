class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.045,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSelect(): void {
    this.playTone(520, 0.07, 'triangle', 0.03);
  }

  public playOrderAdd(): void {
    this.playTone(440, 0.08, 'sine', 0.035);
    this.playTone(587, 0.09, 'sine', 0.03, 0.05);
  }

  public playTurnResolved(): void {
    this.playTone(392, 0.14, 'triangle', 0.045, 0);
    this.playTone(493.88, 0.16, 'triangle', 0.045, 0.08);
    this.playTone(587.33, 0.24, 'sine', 0.05, 0.16);
  }

  public playDiplomacy(): void {
    this.playTone(466, 0.11, 'sine', 0.038, 0);
    this.playTone(622, 0.16, 'sine', 0.035, 0.07);
  }

  public playAlert(): void {
    this.playTone(260, 0.16, 'sawtooth', 0.03, 0);
    this.playTone(220, 0.22, 'sawtooth', 0.028, 0.12);
  }
}

export const soundEngine = new SoundEngine();
