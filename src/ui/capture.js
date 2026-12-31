const LABEL = { me: 'microphone', them: 'computer sound' };
async function tap(who, stream, port) {
  const ctx = new AudioContext({ sampleRate: 16000 }); // the browser resamples to what the recogniser needs
  await ctx.audioWorklet.addModule('app://ui/tap.js');
  const node = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 });
  let last = 0;
  node.port.onmessage = (e) => {
    port.postMessage({ who, samples: e.data });
    if (Date.now() - last > 300) { last = Date.now(); let p = 0; for (const v of e.data) p = Math.max(p, Math.abs(v)); ut.report({ who, level: p }); }
  };
  ctx.createMediaStreamSource(stream).connect(node);
  await ctx.resume();
  return () => { node.port.onmessage = null; stream.getTracks().forEach((t) => { t.onended = null; t.stop(); }); ctx.close().catch(() => {}); };
}
async function mic(id) {
  const real = await microphones(), all = await navigator.mediaDevices.enumerateDevices();
  const usual = all.find((d) => d.kind === 'audioinput' && d.deviceId === 'default');
  if (!real.some((d) => d.deviceId === id)) id = usual && NOT_A_MIC.test(usual.label) ? real[0]?.deviceId : '';
  return openMic(id);
}
const openMic = (id) => navigator.mediaDevices.getUserMedia({ audio: { ...(id ? { deviceId: { exact: id } } : {}), echoCancellation: true, noiseSuppression: false, autoGainControl: true, channelCount: 1 } });
async function system() {
  const s = await navigator.mediaDevices.getDisplayMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: { width: 16, height: 16, frameRate: 1 } });
  s.getVideoTracks().forEach((t) => { t.enabled = false; });
  return new MediaStream(s.getAudioTracks());
}
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data?.audioPort) return;
  const port = e.ports[0], active = {}, ways = { them: system, ...(e.data.micOn ? { me: () => mic(e.data.mic) } : {}) };
  const run = async (who, tries = 0) => {
    const turn = (active[who] = { n: (active[who]?.n || 0) + 1, close: active[who]?.close });
    try {
      const s = await ways[who](), close = await tap(who, s, port);
      if (active[who] !== turn) return close(); // a newer attempt has taken over
      turn.close?.(); turn.close = close; ut.report({ who, on: true });
      s.getAudioTracks()[0].onended = () => { ut.report({ who, on: false }); setTimeout(() => run(who), 700); };
    } catch (err) {
      if (active[who] !== turn) return;
      ut.report({ who, on: false, error: tries === 0 || tries === 5 ? `Platypus cannot hear the ${LABEL[who]}. ${err.name === 'NotAllowedError' ? 'Allow it in Windows Settings > Privacy.' : 'It will keep trying.'}` : undefined });
      setTimeout(() => active[who] === turn && run(who, tries + 1), Math.min(8000, 1500 * (tries + 1)));
    }
  };
  for (const who of Object.keys(ways)) run(who);
  // Plugging in headphones changes where the sound goes, so both sides are opened again.
  let t; const signature = async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind !== 'videoinput').map((d) => d.kind + d.deviceId + d.label).sort().join('|'); let last = ''; signature().then((x) => { last = x; });
  navigator.mediaDevices.addEventListener('devicechange', () => { clearTimeout(t); t = setTimeout(async () => { const now = await signature(); if (now === last) return; last = now; for (const who of Object.keys(ways)) run(who); }, 900); });
});
