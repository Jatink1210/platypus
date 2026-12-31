// Collects 100 ms blocks of mono 16 kHz audio.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1600); this.n = 0; }
  process([input]) {
    if (input.length) for (let i = 0; i < input[0].length; i++) {
      let v = 0; for (const c of input) v += c[i];
      this.buf[this.n++] = v / input.length;
      if (this.n === 1600) { this.port.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(1600); this.n = 0; }
    }
    return true;
  }
});
