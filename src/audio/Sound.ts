import { beepInterval } from '../core/Detector';

/** 모든 소리를 코드로 만든다. 브라우저 정책 때문에 첫 버튼을 누를 때 start를 불러야 한다. */
export class Sound {
  volume = 0.6;
  private context: AudioContext | null = null;
  private untilBeep = 0;

  start(): void {
    try {
      this.context ??= new AudioContext();
      if (this.context.state !== 'running') void this.context.resume().catch(() => {});
    } catch {
      this.context = null; // 소리를 못 내도 게임은 계속된다.
    }
  }

  private tone(frequency: number, delay: number, length: number, gain: number, type: OscillatorType = 'sine'): void {
    const c = this.context;
    if (!c || c.state !== 'running' || this.volume <= 0) return;
    const start = c.currentTime + delay;
    const oscillator = c.createOscillator();
    const envelope = c.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain * this.volume, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(envelope).connect(c.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  /** 탐험 중 매 프레임 부른다. 이번에 신호음이 울렸으면 true. */
  updateDetector(dt: number, distance: number | null): boolean {
    if (distance === null) return false;
    // 갑자기 가까워져도 긴 간격을 기다리지 않는다.
    this.untilBeep = Math.min(this.untilBeep - dt, beepInterval(distance));
    if (this.untilBeep > 0) return false;
    this.untilBeep = beepInterval(distance);
    this.tone(distance < 10 ? 1320 : 640 + 460 * Math.max(0, 1 - distance / 300), 0, 0.07, 0.16);
    return true;
  }

  pickup(): void {
    [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, i * 0.09, 0.7, 0.22));
  }

  returned(): void {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, i * 0.12, 0.9, 0.22, 'triangle'));
  }

  landmark(): void {
    [587, 880].forEach((f, i) => this.tone(f, i * 0.14, 0.6, 0.18, 'triangle'));
  }

  train(): void {
    [659, 523, 587, 392].forEach((f, i) => this.tone(f, i * 0.16, 0.5, 0.16, 'triangle'));
  }

  click(): void {
    this.tone(500, 0, 0.06, 0.14, 'triangle');
  }
}
