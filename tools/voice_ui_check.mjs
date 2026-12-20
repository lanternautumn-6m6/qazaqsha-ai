/* Voice-input UI test: fake microphone plays a WAV file, we simulate holding
 * the mic button (pointer events), release, and verify the transcript + reply.
 *
 * Usage:
 *   EDGE_FAKE_AUDIO=C:\path\voice_kk.wav VOICE_LANG=kk node tools/voice_ui_check.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.join(__dirname, 'ui-shots');
fs.mkdirSync(SHOTS, { recursive: true });

const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9334);
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:8787/';
const LANG = (process.env.VOICE_LANG || 'zh').toLowerCase();
const FAKE_AUDIO = process.env.EDGE_FAKE_AUDIO || '';
if (!FAKE_AUDIO || !fs.existsSync(FAKE_AUDIO)) {
  console.error('EDGE_FAKE_AUDIO is required and must exist');
  process.exit(2);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-qazaqsha-voice-'));
const args = [
  '--headless=new', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
  `--use-file-for-fake-audio-capture=${FAKE_AUDIO}`,
  '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--window-size=1200,900', 'about:blank'
];
const proc = spawn(EDGE, args, { stdio: 'ignore' });

let ws = null;
let seq = 0;
const pending = new Map();
const exceptions = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function connect() {
  let page = null;
  for (let i = 0; i < 80 && !page; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      page = list.find((t) => t.type === 'page');
    } catch (e) { /* retry */ }
    if (!page) await sleep(200);
  }
  if (!page) throw new Error('DevTools page not found');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (ev) => {
    let msg;
    try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString()); } catch (e) { return; }
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
      else p.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      exceptions.push(msg.params && msg.params.exceptionDetails && msg.params.exceptionDetails.text);
    }
  });
}

async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails));
  return r.result ? r.result.value : undefined;
}

async function waitFor(expression, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { if (await evalJs(expression)) return true; } catch (e) { /* poll */ }
    await sleep(300);
  }
  throw new Error('timeout waiting for: ' + expression);
}

const down = (pointerId) => `(() => {
  const b = document.getElementById('micBtn');
  const r = b.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: ${pointerId}, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
  return { cx, cy };
})()`;

const up = (pointerId, y) => `window.dispatchEvent(new PointerEvent('pointerup', { pointerId: ${pointerId}, pointerType: 'touch', isPrimary: true, button: 0, buttons: 0, clientX: 60, clientY: ${y}, bubbles: true, cancelable: true }))`;

const move = (pointerId, y) => `window.dispatchEvent(new PointerEvent('pointermove', { pointerId: ${pointerId}, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: 60, clientY: ${y}, bubbles: true, cancelable: true }))`;

const summary = { lang: LANG, fakeAudio: FAKE_AUDIO };

try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.__errs = [];
      window.addEventListener('error', (e) => window.__errs.push('error: ' + (e.message || e.error)));
      window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + ((e.reason && e.reason.message) || e.reason)));
    `
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url: APP_URL });
  await waitFor('document.readyState === "complete"', 15000);
  await sleep(800);

  if (LANG === 'kk') {
    await evalJs(`document.getElementById('langBtn').click()`);
    await sleep(400);
  }
  summary.dir = await evalJs(`document.documentElement.dir`);

  // First press/release: primes microphone permission, or (when permission is already
  // granted) records a short clip. Wait for a possible reply before the real test.
  await evalJs(down(31));
  await sleep(700);
  await evalJs(up(31, 760));
  await sleep(1200);
  let baseline = await evalJs(`document.querySelectorAll('.msg').length`);
  if (baseline > 0) {
    await waitFor(`(() => {
      const a = [...document.querySelectorAll('.msg.assistant')].pop();
      return !!a && a.querySelector('.msg-tools') && a.querySelector('.msg-tools').style.display === 'flex';
    })()`, 90000);
    baseline = await evalJs(`document.querySelectorAll('.msg').length`);
    await sleep(700);
  }

  summary.beforePress2 = await evalJs(`JSON.stringify({
    msgs: document.querySelectorAll('.msg').length,
    sendStop: document.getElementById('sendBtn').classList.contains('stop'),
    toast: document.getElementById('toast').textContent,
    dir: document.documentElement.dir
  })`);

  // Real hold-to-talk: press, hold ~5 s of fake audio, release.
  const startPress = await evalJs(down(32));
  await sleep(800);
  summary.overlayWhileHolding = await evalJs(`!document.getElementById('recOverlay').hidden`);
  summary.recordingClass = await evalJs(`document.getElementById('micBtn').classList.contains('recording')`);
  summary.toastWhileHolding = await evalJs(`document.getElementById('toast').textContent`);
  summary.recStatusWhileHolding = await evalJs(`document.getElementById('recStatus').textContent`);
  await sleep(4400);
  await evalJs(up(32, startPress ? startPress.cy : 760));

  await waitFor(`(() => {
    const msgs = document.querySelectorAll('.msg');
    if (msgs.length < ${baseline + 2}) return false;
    const a = [...document.querySelectorAll('.msg.assistant')].pop();
    return !!a && a.querySelector('.msg-tools') && a.querySelector('.msg-tools').style.display === 'flex';
  })()`, 120000);
  await sleep(400);

  summary.result = await evalJs(`(() => {
    const all = [...document.querySelectorAll('.msg')];
    const u = [...document.querySelectorAll('.msg.user')].pop();
    const a = [...document.querySelectorAll('.msg.assistant')].pop();
    const userText = u ? u.querySelector('.bubble').textContent : '';
    const reply = a ? a.querySelector('.bubble').textContent : '';
    return JSON.stringify({
      userText,
      reply,
      userHasCJK: /[\\u4e00-\\u9fff]/.test(userText),
      userHasArabic: /[\\u0600-\\u06FF]/.test(userText),
      replyHasCJK: /[\\u4e00-\\u9fff]/.test(reply),
      replyHasArabic: /[\\u0600-\\u06FF]/.test(reply),
      replyHasCyrillic: /[А-Яа-яЁё]/.test(reply),
      msgCount: all.length,
      errs: window.__errs
    });
  })()`);

  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const shotPath = path.join(SHOTS, `07-voice-${LANG}.png`);
  fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
  summary.shot = shotPath;
  summary.exceptions = exceptions;
  console.log(JSON.stringify(summary, null, 2));
} catch (err) {
  console.error('VOICE_UI_CHECK_FAILED:', err && err.stack ? err.stack : err);
  try { console.error(JSON.stringify(summary, null, 2)); } catch (e) { /* ignore */ }
  process.exitCode = 1;
} finally {
  try { if (ws) ws.close(); } catch (e) { /* ignore */ }
  try { proc.kill(); } catch (e) { /* ignore */ }
  setTimeout(() => process.exit(process.exitCode || 0), 300);
}
