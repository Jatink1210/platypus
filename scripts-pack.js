// Builds App/: the folder people run. It works by double-click and can be copied to another PC.
// The new version is made next to the old one and swapped in only when it is complete, so a failed build changes nothing.
const fs = require('fs'), path = require('path');
const at = (...p) => path.join(__dirname, ...p);
(async () => {
  const { packager } = await import('@electron/packager');
  fs.rmSync(at('build'), { recursive: true, force: true });
  const [made] = await packager({ dir: __dirname, out: at('build'), overwrite: true, asar: false, platform: 'win32', arch: 'x64', name: 'Platypus', icon: at('assets/icon.ico'), ignore: [/^\/(App|build|models|data|docs|test|\.git|\.gitignore|scripts-pack\.js)($|\/)/] });
  fs.copyFileSync(at('README.md'), path.join(made, 'README.md'));
  const app = at('App'), old = at('build/old');
  // Saved meetings, settings and downloaded models move across untouched.
  if (fs.existsSync(app)) fs.renameSync(app, old);
  for (const keep of ['data', 'models']) if (fs.existsSync(path.join(old, keep))) fs.renameSync(path.join(old, keep), path.join(made, keep));
  fs.renameSync(made, app);
  fs.rmSync(at('build'), { recursive: true, force: true });
  console.log('Ready:', path.join(app, 'Platypus.exe'));
})().catch((e) => { console.error(e.code === 'EBUSY' || e.code === 'EPERM' ? 'Close Platypus first, then try again.' : e); process.exit(1); });
