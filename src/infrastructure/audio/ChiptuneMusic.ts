import type { MusicPort } from '../../application/ports';
import type { AudioEngine } from './AudioEngine';

// "Pocket tune": an original 8-bar loop. Lead in eighth notes (MIDI; -1 holds, 0 rests).
const LEAD = [72, -1, 76, 79, 76, -1, 74, 72, 69, -1, 72, 76, 74, -1, 72, -1, 69, 72, 77, -1, 76, 74, 72, -1, 74, -1, 71, 74, 79, -1, 0, 0,
  72, -1, 76, 79, 84, -1, 83, 81, 79, -1, 76, -1, 71, 74, 76, -1, 77, 76, 74, 72, 69, -1, 72, 74, 71, -1, 74, -1, 72, -1, 0, 0];
const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50], [48, 52, 55], [40, 43, 47], [41, 45, 48], [43, 47, 50]];
const BPM = 116;
const STEP = 60 / BPM / 4;
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Look-ahead 16th-note sequencer: lead, arpeggio, bass and drums. */
export class ChiptuneMusic implements MusicPort {
  private bus: GainNode | null = null;
  private on = false;
  private step = 0;
  private next = 0;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly engine: AudioEngine) {
    engine.onVisible(() => {
      const a = engine.context;
      if (this.on && a) this.next = Math.max(this.next, a.currentTime + 0.05);
    });
  }

  get playing(): boolean { return this.on; }

  start(): boolean {
    const a = this.engine.context;
    if (!a) return false;
    if (!this.bus) { this.bus = a.createGain(); this.bus.connect(this.engine.output); }
    this.bus.gain.cancelScheduledValues(a.currentTime);
    this.bus.gain.setValueAtTime(0, a.currentTime);
    this.bus.gain.linearRampToValueAtTime(0.55, a.currentTime + 0.4);
    this.on = true;
    this.step = 0;
    this.next = a.currentTime + 0.06;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
    return true;
  }

  stop(): void {
    this.on = false;
    clearInterval(this.timer);
    const a = this.engine.context;
    if (this.bus && a) {
      this.bus.gain.cancelScheduledValues(a.currentTime);
      this.bus.gain.setValueAtTime(this.bus.gain.value, a.currentTime);
      this.bus.gain.linearRampToValueAtTime(0, a.currentTime + 0.25);
    }
  }

  private tick(): void {
    const a = this.engine.context;
    if (!this.on || !a) return;
    while (this.next < a.currentTime + 0.15) {
      this.play(this.step, this.next, a);
      this.step = (this.step + 1) % 128;
      this.next += STEP;
    }
  }

  private note(a: AudioContext, f: number, t: number, dur: number, type: OscillatorType, vol: number): void {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setValueAtTime(vol * 0.8, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.bus!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private hit(a: AudioContext, t: number, dur: number, vol: number, freq: number): void {
    const src = a.createBufferSource();
    const f = a.createBiquadFilter();
    const g = a.createGain();
    src.buffer = this.engine.noiseBuffer;
    f.type = 'highpass';
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.bus!);
    src.start(t);
    src.stop(t + dur);
  }

  private play(i: number, t: number, a: AudioContext): void {
    const bar = Math.floor(i / 16) % 8;
    const b = i % 16;
    const ch = CHORDS[bar];
    if (b % 2 === 0) {
      const k = bar * 8 + b / 2;
      const n = LEAD[k];
      if (n > 0) {
        let len = 1;
        while (LEAD[(k + len) % 64] === -1) len++;
        this.note(a, hz(n), t, STEP * 2 * len * 0.92, 'square', 0.13);
        this.note(a, hz(n) * 1.004, t, STEP * 2 * len * 0.92, 'square', 0.04);
      }
    }
    this.note(a, hz(ch[[0, 1, 2, 1][b % 4]] + 24), t, STEP * 0.8, 'square', 0.035);
    if (b % 4 === 0) this.note(a, hz(ch[0] - 12), t, STEP * 1.8, 'triangle', 0.32);
    else if (b % 4 === 2) this.note(a, hz(ch[0]), t, STEP * 1.2, 'triangle', 0.22);
    if (b % 8 === 0) {
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(this.bus!);
      o.start(t);
      o.stop(t + 0.16);
    }
    if (b % 8 === 4) this.hit(a, t, 0.12, 0.22, 1500);
    if (b % 2 === 0) this.hit(a, t, 0.03, b % 4 === 2 ? 0.09 : 0.05, 7000);
  }
}
