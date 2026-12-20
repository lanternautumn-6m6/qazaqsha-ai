/* Dev-only end-to-end UI check using headless Edge + DevTools Protocol.
 * Usage: node tools/ui_check.mjs   (server must be running first)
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
const PORT = 9333;
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:8787/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-qazaqsha-'));
const proc = spawn(
  EDGE,
  [
    '--headless=new', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--window-size=1200,900', 'about:blank'
  ],
  { stdio: 'ignore' }
);

let ws = null;
let seq = 0;
const pending = new Map();
const exceptionEvents = [];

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
  if (!page) throw new Error('Edge DevTools page not found');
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
      exceptionEvents.push(msg.params && msg.params.exceptionDetails && msg.params.exceptionDetails.text);
    }
  });
}

async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails));
  return r.result ? r.result.value : undefined;
}

async function waitFor(expression, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      if (await evalJs(expression)) return true;
    } catch (e) { /* keep polling */ }
    await sleep(300);
  }
  throw new Error('timeout waiting for: ' + expression);
}

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const file = path.join(SHOTS, name);
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  return file;
}

const summary = {};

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
  await sleep(900);

  summary.initial = await evalJs(`JSON.stringify({
    innerWidth, innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    title: document.title,
    errs: window.__errs
  })`);
  summary.homeShot = await shot('01-home-zh.png');

  // switch to Kazakh (RTL) and screenshot
  await evalJs(`document.getElementById('langBtn').click()`);
  await sleep(400);
  summary.kk = await evalJs(`JSON.stringify({dir: document.documentElement.dir, lang: document.documentElement.lang})`);
  summary.kkShot = await shot('02-home-kk.png');

  // back to Chinese, send a real chat message
  await evalJs(`document.getElementById('langBtn').click()`);
  await sleep(300);
  await evalJs(`(() => {
    const ta = document.getElementById('chatInput');
    ta.value = 'سالەم! ماعان قىسقا جاۋاب بەر.';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('sendBtn').click();
    return true;
  })()`);
  await waitFor(`document.querySelectorAll('.msg').length >= 2 && document.querySelector('.msg.assistant .msg-tools') && document.querySelector('.msg.assistant .msg-tools').style.display === 'flex'`, 90000);
  await sleep(300);
  summary.chat = await evalJs(`JSON.stringify({
    msgs: document.querySelectorAll('.msg').length,
    reply: document.querySelector('.msg.assistant:last-of-type .bubble') ? document.querySelector('.msg.assistant:last-of-type .bubble').textContent : '',
    overflow: document.documentElement.scrollWidth > innerWidth,
    errs: window.__errs
  })`);
  summary.chatShot = await shot('03-chat.png');

  // translate zh -> kk
  await evalJs(`document.getElementById('tabTranslate').click()`);
  await sleep(300);
  await evalJs(`(() => {
    const ta = document.getElementById('trInput');
    ta.value = '很高兴认识你，祝你身体健康！';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('trBtn').click();
    return true;
  })()`);
  await waitFor(`document.getElementById('trCopy').disabled === false && !document.getElementById('trBtn').classList.contains('stop')`, 90000);
  await sleep(300);
  summary.translate = await evalJs(`JSON.stringify({
    input: document.getElementById('trInput').value,
    result: document.getElementById('trResult').textContent,
    copyEnabled: !document.getElementById('trCopy').disabled,
    overflow: document.documentElement.scrollWidth > innerWidth,
    errs: window.__errs
  })`);
  summary.trShot = await shot('04-translate-zh.png');

  // translate view in Kazakh (RTL)
  await evalJs(`document.getElementById('langBtn').click()`);
  await sleep(400);
  summary.trKkShot = await shot('05-translate-kk.png');

  // Kazakh mode: a Chinese question must get a Kazakh (Arabic script) answer
  await evalJs(`document.getElementById('tabChat').click()`);
  await sleep(300);
  await evalJs(`(() => {
    const ta = document.getElementById('chatInput');
    ta.value = '请用一句话介绍你自己。';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('sendBtn').click();
    return true;
  })()`);
  await waitFor(`document.querySelectorAll('.msg').length >= 4 && [...document.querySelectorAll('.msg.assistant')].pop().querySelector('.msg-tools').style.display === 'flex'`, 90000);
  await sleep(300);
  summary.kkChat = await evalJs(`(() => {
    const a = [...document.querySelectorAll('.msg.assistant')].pop();
    const reply = a ? a.querySelector('.bubble').textContent : '';
    return JSON.stringify({
      reply,
      hasArabic: /[\\u0600-\\u06FF]/.test(reply),
      hasCyrillic: /[А-Яа-яЁё]/.test(reply),
      overflow: document.documentElement.scrollWidth > innerWidth,
      errs: window.__errs
    });
  })()`);
  summary.kkChatShot = await shot('06-chat-kk.png');

  // read-aloud button on the latest answer
  const ttsStart = Date.now();
  summary.speakClicked = await evalJs(`(() => {
    const a = [...document.querySelectorAll('.msg.assistant')].pop();
    const b = a ? a.querySelector('.speak-btn') : null;
    if (!b) return false;
    b.click();
    return true;
  })()`);
  let ttsActive = false;
  try {
    await waitFor(`(() => {
      const a = [...document.querySelectorAll('.msg.assistant')].pop();
      const b = a ? a.querySelector('.speak-btn') : null;
      return !!b && (b.classList.contains('is-playing') || b.classList.contains('is-loading'));
    })()`, 30000);
    ttsActive = true;
    await waitFor(`(() => {
      const a = [...document.querySelectorAll('.msg.assistant')].pop();
      const b = a ? a.querySelector('.speak-btn') : null;
      return !!b && !b.classList.contains('is-playing') && !b.classList.contains('is-loading');
    })()`, 120000);
    summary.tts = { started: true, finished: true, seconds: Math.round((Date.now() - ttsStart) / 1000) };
  } catch (e) {
    summary.tts = { started: ttsActive, finished: false, error: String(e), toast: await evalJs(`document.getElementById('toast').textContent`) };
  }

  summary.exceptions = exceptionEvents;
  console.log(JSON.stringify(summary, null, 2));
} catch (err) {
  console.error('UI_CHECK_FAILED:', err && err.stack ? err.stack : err);
  try { console.error(JSON.stringify(summary, null, 2)); } catch (e) { /* ignore */ }
  process.exitCode = 1;
} finally {
  try { if (ws) ws.close(); } catch (e) { /* ignore */ }
  try { proc.kill(); } catch (e) { /* ignore */ }
  setTimeout(() => process.exit(process.exitCode || 0), 300);
}
