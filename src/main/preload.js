const { contextBridge, ipcRenderer } = require('electron');
const EVENTS = ['settings', 'live', 'speech', 'answer', 'notes', 'download', 'problem', 'capture', 'open-meeting', 'past', 'ready', 'bank'];
contextBridge.exposeInMainWorld('ut', {
  call: async (name, arg) => { const r = await ipcRenderer.invoke('ut', name, arg); if (r.error) throw new Error(r.error); return r.ok; },
  on: (ch, fn) => { if (EVENTS.includes(ch)) ipcRenderer.on(ch, (_e, d) => fn(d)); },
  report: (m) => ipcRenderer.send('capture', m),
});
ipcRenderer.on('audio-port', (e, d) => window.postMessage({ audioPort: true, ...d }, '*', e.ports));
