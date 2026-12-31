'use strict';
const fs = require('fs'), path = require('path');
const { execFile } = require('child_process');

/** Reads a document from disk, or from bytes already in memory. */
async function readDocument(file, bytes) {
  const ext = path.extname(file).toLowerCase(), buf = bytes || fs.readFileSync(file);
  if (ext === '.docx') return (await require('mammoth').extractRawText({ buffer: buf })).value;
  if (ext === '.pdf') {
    const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await pdf.getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise;
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); out.push(c.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('')); }
    return out.join('\n\n');
  }
  return buf.toString('utf8').replace(/^\ufeff/, '');
}

// Uses the text reader built into Windows: no extra model, and quick on any PC.
const OCR = `$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime];$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime];$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics,ContentType=WindowsRuntime]
$g=([WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
function W($o,$t){$k=$g.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait();$k.Result}
$f=W ([Windows.Storage.StorageFile]::GetFileFromPathAsync($env:UT_IMG)) ([Windows.Storage.StorageFile]);$s=W ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$d=W ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder]);$b=W ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$e=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages();$r=W ($e.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult]);$r.Lines|%{$_.Text}`;
function readImage(file) {
  return new Promise((ok, no) => execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32\\WindowsPowerShell\\v1.0\\powershell.exe'), ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(OCR, 'utf16le').toString('base64')], { windowsHide: true, timeout: 30000, env: { ...process.env, UT_IMG: file } }, (e, out) => (e ? no(new Error('Windows could not read the text on screen.')) : ok(out.trim()))));
}

const stamp = (t) => new Date(t).toLocaleString();
function toMarkdown(m) {
  return [`# ${m.title}`, `_${stamp(m.started)}_`, m.notes, m.email && `## Follow-up email\n\n${m.email}`, m.pad && `## My typed notes\n\n${m.pad}`, `## Transcript\n\n${m.lines.map((l) => `**${l.who === 'me' ? 'Me' : 'Them'}** (${new Date(l.at).toLocaleTimeString()}): ${l.text}`).join('\n\n')}`].filter(Boolean).join('\n\n') + '\n';
}
const toText = (m) => toMarkdown(m).replace(/^#+ /gm, '').replace(/\*\*|_/g, '');
module.exports = { readDocument, readImage, toMarkdown, toText };
