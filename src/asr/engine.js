'use strict';
const path = require('path');

function createRecognizer(sherpa, { kind, dir, threads }) {
  const f = (n) => path.join(dir, n);
  const modelConfig = kind === 'omni' ? { omnilingual: { model: f('model.int8.onnx') }, tokens: f('tokens.txt') } : kind === 'moonshine'
    ? { moonshine: { encoder: f('encoder_model.ort'), mergedDecoder: f('decoder_model_merged.ort') }, tokens: f('tokens.txt') }
    : { transducer: { encoder: f('encoder.int8.onnx'), decoder: f('decoder.int8.onnx'), joiner: f('joiner.int8.onnx') }, tokens: f('tokens.txt'), modelType: 'nemo_transducer' };
  return sherpa.OfflineRecognizer.createAsync({
    featConfig: { sampleRate: 16000, featureDim: 80 },
    modelConfig: { ...modelConfig, numThreads: threads, provider: 'cpu', debug: 0 },
  });
}

/** Seconds of work per second of speech, measured on this PC with steady synthetic audio. */
async function measure(recognizer, seconds = 5) {
  const a = new Float32Array(16000 * seconds);
  for (let i = 0; i < a.length; i++) a[i] = 0.1 * Math.sin(i / 14) * Math.sin(i / 1900);
  let best = Infinity;
  for (let k = 0; k < 3; k++) {
    const t = process.hrtime.bigint();
    const s = recognizer.createStream();
    s.acceptWaveform({ samples: a, sampleRate: 16000 });
    await recognizer.decodeAsync(s);
    best = Math.min(best, Number(process.hrtime.bigint() - t) / 1e9 / seconds);
  }
  return best;
}
module.exports = { createRecognizer, measure };
