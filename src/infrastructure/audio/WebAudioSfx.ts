import type { SfxName, SoundPort } from '../../application/ports';
import type { AudioEngine } from './AudioEngine';

const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];

/** Tiny chiptune synth for UI feedback: square/triangle blips and filtered noise. */
export class WebAudioSfx implements SoundPort {
  private muted = false;
  private lastBlip = 0;
  constructor(private readonly engine: AudioEngine) {}

  setMuted(m: boolean): void { this.muted = m; }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType = 'square', vol = 0.5, at = 0): void {
    const a = this.engine.context;
    if (!a) return;
    const t = a.currentTime + at;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.engine.output);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.3, freq = 3000, at = 0): void {
    const a = this.engine.context;
    if (!a) return;
    const t = a.currentTime + at;
    const src = a.createBufferSource();
    const f = a.createBiquadFilter();
    const g = a.createGain();
    src.buffer = this.engine.noiseBuffer;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(200, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.engine.output);
    src.start(t);
    src.stop(t + dur);
  }

  /** Rate-limits rapid blips while dragging. */
  private throttled(ms: number): boolean {
    const n = performance.now();
    if (n - this.lastBlip < ms) return false;
    this.lastBlip = n;
    return true;
  }

  play(name: SfxName, arg = 0): void {
    if (this.muted) return;
    const i = Math.max(0, Math.round(arg)) % 16;
    switch (name) {
      case 'tool': this.tone(660, 990, 0.07, 'square', 0.35); break;
      case 'color': this.tone(SCALE[i], SCALE[i], 0.09, 'triangle', 0.6); this.tone(SCALE[i] * 2, SCALE[i] * 2, 0.05, 'square', 0.12, 0.03); break;
      case 'undo': this.tone(700, 280, 0.12, 'square', 0.3); break;
      case 'redo': this.tone(280, 700, 0.12, 'square', 0.3); break;
      case 'grid': { const on = arg > 0; this.tone(on ? 880 : 440, on ? 880 : 440, 0.04, 'square', 0.3); this.tone(on ? 1320 : 330, on ? 1320 : 330, 0.05, 'square', 0.3, 0.06); break; }
      case 'clear': this.noise(0.35, 0.45, 5000); this.tone(880, 80, 0.4, 'sawtooth', 0.18); break;
      case 'fill': this.tone(200, 1200, 0.22, 'triangle', 0.5); this.noise(0.18, 0.12, 2500, 0.02); break;
      case 'pick': this.tone(1568, 2093, 0.06, 'square', 0.25); break;
      case 'draw': if (this.throttled(35)) this.tone(SCALE[i], SCALE[i], 0.035, 'square', 0.15); break;
      case 'erase': if (this.throttled(45)) this.noise(0.04, 0.25, 4000); break;
      case 'export': [523, 659, 784, 1047].forEach((f, k) => this.tone(f, f, 0.12, 'square', 0.3, k * 0.08)); break;
      case 'size': this.tone(392, 392, 0.06, 'square', 0.3); this.tone(587, 587, 0.08, 'square', 0.3, 0.07); break;
      case 'nope': this.tone(150, 110, 0.18, 'square', 0.3); break;
      case 'click': this.tone(520, 520, 0.03, 'square', 0.2); break;
      case 'shape': this.tone(440, 660, 0.06, 'triangle', 0.5); this.tone(660, 990, 0.08, 'triangle', 0.4, 0.06); break;
      case 'zoom': this.tone(300 + arg * 60, 300 + arg * 60, 0.04, 'square', 0.2); break;
      case 'palette': for (let k = 0; k < 8; k++) this.tone(SCALE[(k * 2) % 16], SCALE[(k * 2) % 16], 0.07, 'square', 0.22, k * 0.05); break;
      case 'brush': this.tone(660 / Math.max(1, arg), 660 / Math.max(1, arg), 0.07, 'square', 0.3); break;
      case 'frame': this.tone(SCALE[i] * 0.5, SCALE[i] * 0.5, 0.05, 'square', 0.25); break;
    }
  }
}
