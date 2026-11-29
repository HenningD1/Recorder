// KI-Rauschunterdrückung (RNNoise) als AudioWorklet für den Ton-Recorder.
// RNNoise arbeitet mit 48 kHz in Blöcken zu 480 Samples (10 ms). Das Web-Audio-System liefert
// Blöcke zu 128 Samples – deshalb wird hier gepuffert. Zusätzliche Latenz: 10 ms.
import createRNNWasmModuleSync from './rnnoise-sync.js';

const FRAME = 480;
const RING = 2048, MASK = RING - 1;
let M = null;                                   // eine WASM-Instanz pro Audio-Kontext, von allen Knoten geteilt

class RnnoiseProc extends AudioWorkletProcessor {
  constructor(opts) {
    super();
    const p = (opts && opts.processorOptions) || {};
    if (!M) M = createRNNWasmModuleSync();
    this.report = !!p.report;
    this.chans = [];
    this.alive = true;
    this.vad = 0; this.cnt = 0;
    this.port.onmessage = e => { if (e.data === 'free') this.free(); };
  }
  addChannel() {
    const ch = {
      st: M._rnnoise_create(0),
      pIn: M._malloc(FRAME * 4), pOut: M._malloc(FRAME * 4),
      inBuf: new Float32Array(FRAME), inPos: 0,
      ring: new Float32Array(RING), r: 0, w: FRAME          // 10 ms Vorlauf, damit immer Daten bereitliegen
    };
    this.chans.push(ch);
  }
  free() {
    if (!this.alive) return;
    this.alive = false;
    for (const ch of this.chans) { M._rnnoise_destroy(ch.st); M._free(ch.pIn); M._free(ch.pOut); }
    this.chans = [];
  }
  frame(ch) {
    let H = M.HEAPF32, a = ch.pIn >> 2;
    for (let i = 0; i < FRAME; i++) H[a + i] = ch.inBuf[i] * 32768;      // RNNoise erwartet 16-bit-Wertebereich
    const v = M._rnnoise_process_frame(ch.st, ch.pOut, ch.pIn);
    if (v > this.vad) this.vad = v;
    H = M.HEAPF32; const b = ch.pOut >> 2;
    for (let i = 0; i < FRAME; i++) ch.ring[(ch.w + i) & MASK] = H[b + i] / 32768;
    ch.w = (ch.w + FRAME) & MASK;
  }
  process(inputs, outputs) {
    if (!this.alive) return false;
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length;
    while (this.chans.length < out.length) this.addChannel();
    for (let c = 0; c < out.length; c++) {
      const ic = inp && inp.length ? inp[Math.min(c, inp.length - 1)] : null, oc = out[c], ch = this.chans[c];
      for (let i = 0; i < n; i++) {
        ch.inBuf[ch.inPos++] = ic ? ic[i] : 0;
        if (ch.inPos === FRAME) { this.frame(ch); ch.inPos = 0; }
        oc[i] = ch.ring[ch.r]; ch.r = (ch.r + 1) & MASK;
      }
    }
    if (this.report && (this.cnt += n) >= sampleRate * 0.2) { this.port.postMessage({ vad: this.vad }); this.cnt = 0; this.vad = 0; }
    return true;
  }
}
registerProcessor('rnnoise-proc', RnnoiseProc);
