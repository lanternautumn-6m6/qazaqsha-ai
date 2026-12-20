/* Qazaqsha AI — front-end logic (no build step, no external dependencies) */
(() => {
  'use strict';

  /* ------------------------------ i18n ---------------------------------- */
  const I18N = {
    zh: {
      appName: '哈萨克语 AI 助手',
      brandName: '哈萨克语 AI',
      tagline: '聊天 · 翻译 · 写作',
      tabChat: '对话',
      tabTranslate: '翻译',
      newChat: '新对话',
      confirmClear: '确定要清空当前对话吗？',
      emptyTitle: '你好！我是你的哈萨克语 AI 助手',
      emptyDesc: '用中文或哈萨克语（阿拉伯字母）输入都可以，我能聊天、翻译和帮你写作。',
      quickStart: '快速开始',
      tip1: '帮我用哈萨克语写一段自我介绍',
      tip2: '把“很高兴认识你”翻译成哈萨克语',
      tip3: '写一条通知：明天上午十点开会',
      tip4: '教我几句日常哈萨克语',
      inputPlaceholder: '输入消息…',
      send: '发送',
      stop: '停止',
      typing: '正在回复…',
      copy: '复制',
      copied: '已复制',
      ttsSpeak: '朗读',
      ttsLoading: '准备语音…',
      ttsFailed: '语音生成失败，请稍后再试。',
      ttsTruncated: '回答较长，只朗读了前半部分。',
      asrHold: '按住说话',
      recHold: '松开发送 · 上滑取消',
      recCancel: '松开取消',
      recRecognizing: '正在识别…',
      asrPermission: '需要麦克风权限，请在浏览器里允许',
      asrUnsupported: '这个浏览器不支持录音，请换用 Chrome、Edge 或 Safari',
      asrInsecure: '语音输入需要 HTTPS 或本机访问（手机请用公网 https 网址）',
      asrTooShort: '说话时间太短，请按住多说一点',
      asrFailed: '语音识别失败，请稍后再试',
      asrNoSpeech: '没有听清，请再说一次',
      asrBusy: '请等当前回复完成',
      asrAsking: '正在请求麦克风权限…',
      asrReady: '麦克风已就绪，请按住按钮说话',
      translateTitle: '中哈互译',
      translateDesc: '输入中文或哈萨克语，翻译成另一种语言。',
      langZh: '中文',
      langKk: '哈萨克语',
      dirZhKk: '中文 → 哈萨克语',
      dirKkZh: '哈萨克语 → 中文',
      translateBtn: '翻译',
      translating: '翻译中…',
      resultPlaceholder: '译文会显示在这里',
      translatePlaceholder: '在这里输入要翻译的内容…',
      clear: '清空',
      errorNetwork: '网络出错了，请稍后再试。',
      errorGeneric: '出了点问题，请重试。',
      errorNoKey: '服务未配置 API Key。',
      disclaimer: 'AI 生成内容可能有误，重要信息请核实。',
      switchLang: '切换到哈萨克语',
      switchLabel: 'قازاقشا',
      translateDirection: '翻译方向'
    },
    kk: {
      appName: 'قازاقشا AI كومەكشى',
      brandName: 'قازاقشا AI',
      tagline: 'سويلەسۋ · اۋدارۋ · جازۋ',
      tabChat: 'سويلەسۋ',
      tabTranslate: 'اۋدارۋ',
      newChat: 'جاڭا سويلەسۋ',
      confirmClear: 'اعىمداعى سويلەسۋدى تازالاۋ كەرەك پە؟',
      emptyTitle: 'سالەم! مەن سەنىڭ قازاقشا AI كومەكشىڭ',
      emptyDesc: 'قىتايشا نەمەسە قازاقشا (اراب ارپى) جازساڭ دا بولادى، مەن سويلەسەمىن، اۋدارامىن جانە جازۋعا كومەكتەسەمىن.',
      quickStart: 'تەز باستاۋ',
      tip1: 'قازاقشا وزىم تۋرالى قىسقاشا تانىستىرۋ جازىپ بەر',
      tip2: '«سەنىمەن تانىسقانىما قۋانىشتىم» دەگەندى قازاقشاعا اۋدار',
      tip3: 'حابارلاما جاز: ەرتەڭ ساعات ونەدە جيىن',
      tip4: 'كۇندەلىكتى قازاقشا بىرنەشە سويلەم ۇيرەت',
      inputPlaceholder: 'حابار جازىڭىز…',
      send: 'جىبەرۋ',
      stop: 'توقتاتۋ',
      typing: 'جاۋاپ جازىلۋدا…',
      copy: 'كوشىرۋ',
      copied: 'كوشىرىلدى',
      ttsSpeak: 'وقىپ بەر',
      ttsLoading: 'داۋىس دايىندالۋدا…',
      ttsFailed: 'داۋىس جاساۋ ساتسىز بولدى، كەيىنىرەك قايتا سىناڭىز.',
      ttsTruncated: 'جاۋاپ ۇزىن، تەك العاشقى بولىگى عانا وقىلادى.',
      asrHold: 'باسىپ تۇرىپ سويلەڭ',
      recHold: 'جىبەرۋ ءۇشىن قويىڭ · جوعارى سىيرىپ توقتاتۋ',
      recCancel: 'توقتاتۋ ءۇشىن قويىڭ',
      recRecognizing: 'تانىپ جاتىر…',
      asrPermission: 'ميكروفون رۇقساتى قاجەت، شولگىشتە رۇقسات بەرىڭ',
      asrUnsupported: 'بۇل شولگىش دىبىس جازۋدى قولدامايدى، Chrome، Edge نەمەسە Safari قولدانىڭ',
      asrInsecure: 'داۋىس ارقىلى ەنگىزۋ ءۇشىن HTTPS نەمەسە جەرگىلىكتى قولجەتىمدىلىك قاجەت (تەلەفوندا اشىق https مەكەنجايىن قولدانىڭ)',
      asrTooShort: 'سويلەۋ ۋاقىتى وتە قىسقا، باسىپ تۇرىپ كوبىرەك سويلەڭ',
      asrFailed: 'داۋىس تانۋ ساتسىز بولدى، كەيىنىرەك قايتا كورىڭ',
      asrNoSpeech: 'انىق ەستىلمەدى، قايتا سويلەڭ',
      asrBusy: 'اعىمداعى جاۋاپ اياقتالعانشا كۇتە تۇرىڭ',
      asrAsking: 'ميكروفون رۇقساتى سۇرالۋدا…',
      asrReady: 'ميكروفون دايىن، تۇيمەنى باسىپ تۇرىپ سويلەڭ',
      translateTitle: 'قىتايشا-قازاقشا اۋدارۋ',
      translateDesc: 'قىتايشا نەمەسە قازاقشا جازىڭىز، ەكىنشى تىلگە اۋدارىپ بەرەمىن.',
      langZh: 'قىتايشا',
      langKk: 'قازاقشا',
      dirZhKk: 'قىتايشا → قازاقشا',
      dirKkZh: 'قازاقشا → قىتايشا',
      translateBtn: 'اۋدارۋ',
      translating: 'اۋدارىلۋدا…',
      resultPlaceholder: 'اۋدارما وسىندا كورىنەدى',
      translatePlaceholder: 'اۋدارىلاتىن ماعلۇماتتى وسىندا جازىڭىز…',
      clear: 'تازالاۋ',
      errorNetwork: 'جەلى قاتەسى، كەيىنىرەك قايتا سىناڭىز.',
      errorGeneric: 'بىراز ماسەلە شىقتى، قايتا سىناڭىز.',
      errorNoKey: 'قىزمەتتە API Key ورناتىلماعان.',
      disclaimer: 'AI جاساعان ماعلۇمات قاتە بولۋى مۇمكىن، ماڭىزدى اقپاراتتى تەكسەرىڭىز.',
      switchLang: 'قىتايشاعا اۋىسۋ',
      switchLabel: '中文',
      translateDirection: 'اۋدارۋ باعىتى'
    }
  };

  const STORAGE = {
    lang: 'qazaqsha.lang.v1',
    chat: 'qazaqsha.chat.v1',
    dir: 'qazaqsha.translate.dir.v1',
    input: 'qazaqsha.translate.input.v1'
  };

  const ICON_SEND =
    '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
  const ICON_STOP =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>';
  const ICON_SPARKLE =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm7 11l.9 2.6 2.6.9-2.6.9L19 20l-.9-2.6-2.6-.9 2.6-.9L19 13z"/></svg>';
  const ICON_COPY =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_SPEAKER =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';

  const state = {
    lang: 'zh',
    tab: 'chat',
    messages: [],
    busy: false,
    abort: null,
    trDir: 'zh2kk',
    trBusy: false,
    trAbort: null,
    trResultText: '',
    trJob: 0,
    asrBusy: false
  };

  const $ = (id) => document.getElementById(id);

  /* ------------------------------ helpers ------------------------------- */
  function t(key) {
    const dict = I18N[state.lang] || I18N.zh;
    return dict[key] != null ? dict[key] : (I18N.zh[key] != null ? I18N.zh[key] : key);
  }

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  async function copyText(text) {
    if (!text) return;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) { ok = false; }
    }
    showToast(ok ? t('copied') : t('errorGeneric'));
  }

  /* ------------------------------- TTS ------------------------------------ */
  const tts = {
    cache: new Map(),
    key: null,
    button: null,
    loading: false,
    playing: false,
    abort: null
  };
  let ttsAudio = null;
  let ttsToken = 0;

  function detectTtsLang(text) {
    const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const cyrillic = (text.match(/[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/g) || []).length;
    if (arabic > 0 && arabic >= cjk) return 'kk';
    if (cjk > 0) return 'zh';
    if (cyrillic > 0) return 'kk';
    return state.lang === 'kk' ? 'kk' : 'zh';
  }

  function refreshSpeakLabels() {
    document.querySelectorAll('.speak-btn').forEach((btn) => {
      const active = tts.button === btn && tts.key !== null;
      const loading = active && tts.loading;
      const playing = active && tts.playing;
      btn.classList.toggle('is-loading', loading);
      btn.classList.toggle('is-playing', playing);
      const label = loading ? t('ttsLoading') : (playing ? t('stop') : t('ttsSpeak'));
      const labelEl = btn.querySelector('.speak-label');
      if (labelEl) labelEl.textContent = label;
      btn.setAttribute('aria-label', label);
      btn.title = label;
    });
  }

  function resetTtsUi() {
    tts.key = null;
    tts.button = null;
    tts.loading = false;
    tts.playing = false;
    refreshSpeakLabels();
  }

  function stopTts() {
    ttsToken++;
    if (tts.abort) {
      try { tts.abort.abort(); } catch (e) { /* ignore */ }
      tts.abort = null;
    }
    if (ttsAudio) {
      try { ttsAudio.pause(); } catch (e) { /* ignore */ }
      ttsAudio = null;
    }
    resetTtsUi();
  }

  async function toggleSpeak(rawText, button) {
    const text = (rawText == null ? '' : String(rawText)).trim();
    if (!text) return;
    const lang = detectTtsLang(text);
    const key = lang + '|' + text;

    if (tts.key === key && tts.button === button) {
      stopTts();
      return;
    }
    stopTts();

    const token = ++ttsToken;
    tts.key = key;
    tts.button = button;
    tts.loading = true;
    tts.playing = false;
    refreshSpeakLabels();

    try {
      let url = tts.cache.get(key);
      let truncated = false;

      if (!url) {
        const ctrl = new AbortController();
        tts.abort = ctrl;
        let res;
        try {
          res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, lang }),
            signal: ctrl.signal
          });
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          throw new Error(t('errorNetwork'));
        }
        if (token !== ttsToken) return;
        if (!res.ok) {
          let msg = t('ttsFailed');
          try {
            const data = await res.json();
            if (data && data.error) msg = data.error;
          } catch (e) { /* ignore */ }
          throw new Error(msg);
        }
        truncated = res.headers.get('X-TTS-Truncated') === '1';
        const blob = await res.blob();
        if (token !== ttsToken) return;
        if (!blob.size) throw new Error(t('ttsFailed'));
        url = URL.createObjectURL(blob);
        tts.cache.set(key, url);
        if (tts.cache.size > 16) {
          const first = tts.cache.keys().next().value;
          if (first && first !== key) {
            URL.revokeObjectURL(tts.cache.get(first));
            tts.cache.delete(first);
          }
        }
      }

      tts.abort = null;
      tts.loading = false;
      tts.playing = true;
      ttsAudio = new Audio(url);
      ttsAudio.onended = () => {
        if (token !== ttsToken) return;
        ttsAudio = null;
        resetTtsUi();
      };
      ttsAudio.onerror = () => {
        if (token !== ttsToken) return;
        ttsAudio = null;
        showToast(t('ttsFailed'));
        resetTtsUi();
      };
      refreshSpeakLabels();
      await ttsAudio.play();
      if (token === ttsToken && truncated) showToast(t('ttsTruncated'));
    } catch (err) {
      if (token !== ttsToken) return;
      if (err && err.name === 'AbortError') {
        resetTtsUi();
        return;
      }
      showToast((err && err.message) || t('ttsFailed'));
      resetTtsUi();
    }
  }

  /* --------------------------- 语音输入 (ASR) ----------------------------- */
  const rec = {
    active: false,
    pointerId: null,
    startY: 0,
    cancel: false,
    stream: null,
    recorder: null,
    chunks: [],
    mime: '',
    startedAt: 0,
    timer: null,
    lang: 'zh'
  };
  let micReady = false;
  let recToken = 0;

  if (navigator.permissions && navigator.permissions.query) {
    try {
      navigator.permissions.query({ name: 'microphone' }).then((p) => {
        if (p.state === 'granted') micReady = true;
      }).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  function updateMicState() {
    const btn = $('micBtn');
    if (!btn) return;
    const disabled = state.busy || state.asrBusy;
    btn.classList.toggle('is-disabled', disabled);
    btn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
    btn.setAttribute('aria-label', t('asrHold'));
    btn.title = t('asrHold');
  }

  function fmtRecTime(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function showRecOverlay(mode) {
    const overlay = $('recOverlay');
    const panel = $('recPanel');
    const status = $('recStatus');
    const time = $('recTime');
    if (mode === 'hide') { overlay.hidden = true; return; }
    overlay.hidden = false;
    panel.classList.toggle('processing', mode === 'processing');
    panel.classList.remove('cancel');
    if (mode === 'processing') {
      status.textContent = t('recRecognizing');
      time.textContent = '';
    } else {
      status.textContent = t('recHold');
      time.textContent = '0:00';
    }
  }

  function refreshRecOverlay() {
    const panel = $('recPanel');
    const status = $('recStatus');
    const time = $('recTime');
    if (panel.classList.contains('processing')) return;
    panel.classList.toggle('cancel', rec.cancel);
    status.textContent = rec.cancel ? t('recCancel') : t('recHold');
    time.textContent = rec.cancel ? '' : fmtRecTime(Date.now() - rec.startedAt);
  }

  function stopRecStream() {
    if (rec.stream) {
      try { rec.stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* ignore */ }
      rec.stream = null;
    }
  }

  function resetRec() {
    if (rec.timer) { clearInterval(rec.timer); rec.timer = null; }
    rec.active = false;
    rec.pointerId = null;
    rec.cancel = false;
    rec.chunks = [];
    rec.recorder = null;
    rec.mime = '';
    rec.startedAt = 0;
    stopRecStream();
    const btn = $('micBtn');
    if (btn) btn.classList.remove('recording');
  }

  async function primeMicrophone() {
    if (!window.isSecureContext) { showToast(t('asrInsecure')); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast(t('asrUnsupported')); return; }
    showToast(t('asrAsking'));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      stream.getTracks().forEach((t) => t.stop());
      micReady = true;
      showToast(t('asrReady'));
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) showToast(t('asrPermission'));
      else if (err && err.name === 'NotFoundError') showToast(t('asrUnsupported'));
      else showToast(t('asrFailed'));
    }
  }

  function pickAudioMime() {
    if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/aac'];
    for (const m of candidates) {
      try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) { /* ignore */ }
    }
    return '';
  }

  function beginPress(e) {
    if (rec.active) return;
    if (state.asrBusy) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (state.busy) { showToast(t('asrBusy')); return; }
    if (!window.isSecureContext) { showToast(t('asrInsecure')); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      showToast(t('asrUnsupported'));
      return;
    }
    e.preventDefault();
    if (!micReady) { primeMicrophone(); return; }

    rec.active = true;
    rec.pointerId = e.pointerId;
    rec.startY = e.clientY;
    rec.cancel = false;
    rec.chunks = [];
    rec.recorder = null;
    rec.stream = null;
    rec.mime = '';
    rec.startedAt = 0;
    rec.lang = state.lang;
    const token = ++recToken;
    $('micBtn').classList.add('recording');
    showRecOverlay('recording');
    refreshRecOverlay();

    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false
    }).then((stream) => {
      if (!rec.active || token !== recToken) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      rec.stream = stream;
      const mime = pickAudioMime();
      let mr;
      try {
        mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 48000 }) : new MediaRecorder(stream);
      } catch (err) {
        try {
          mr = new MediaRecorder(stream);
        } catch (err2) {
          recToken++;
          rec.active = false;
          showRecOverlay('hide');
          resetRec();
          showToast(t('asrUnsupported'));
          return;
        }
      }
      rec.recorder = mr;
      rec.mime = mr.mimeType || mime || 'audio/webm';
      mr.ondataavailable = (ev) => { if (ev.data && ev.data.size) rec.chunks.push(ev.data); };
      mr.onstop = () => onRecorderStopped(token);
      rec.startedAt = Date.now();
      try {
        mr.start(100);
      } catch (err) {
        recToken++;
        rec.active = false;
        showRecOverlay('hide');
        resetRec();
        showToast(t('asrFailed'));
        return;
      }
      refreshRecOverlay();
      rec.timer = setInterval(() => {
        if (!rec.active) return;
        refreshRecOverlay();
        if (Date.now() - rec.startedAt >= 60000) finishPress(rec.cancel);
      }, 200);
    }).catch((err) => {
      if (token !== recToken) return;
      recToken++;
      rec.active = false;
      showRecOverlay('hide');
      resetRec();
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) showToast(t('asrPermission'));
      else showToast(t('asrFailed'));
    });
  }

  function finishPress(cancel) {
    if (!rec.active) return;
    if (cancel) rec.cancel = true;
    rec.active = false;
    if (rec.timer) { clearInterval(rec.timer); rec.timer = null; }
    const btn = $('micBtn');
    if (btn) btn.classList.remove('recording');
    const mr = rec.recorder;
    if (mr && mr.state !== 'inactive') {
      try { mr.stop(); }
      catch (e) { onRecorderStopped(recToken); }
    } else {
      recToken++;
      showRecOverlay('hide');
      resetRec();
    }
  }

  function onRecorderStopped(token) {
    if (token !== recToken) return;
    const chunks = rec.chunks.slice();
    const mime = rec.mime || 'audio/webm';
    const duration = rec.startedAt ? (Date.now() - rec.startedAt) : 0;
    const cancelled = rec.cancel;
    stopRecStream();
    rec.recorder = null;
    rec.chunks = [];

    if (cancelled) {
      showRecOverlay('hide');
      resetRec();
      return;
    }
    if (duration < 500 || chunks.length === 0) {
      showRecOverlay('hide');
      showToast(t('asrTooShort'));
      resetRec();
      return;
    }
    const blob = new Blob(chunks, { type: mime });
    if (!blob.size) {
      showRecOverlay('hide');
      showToast(t('asrTooShort'));
      resetRec();
      return;
    }
    const lang = rec.lang || state.lang;
    resetRec();
    uploadVoice(blob, lang, token);
  }

  async function uploadVoice(blob, lang, token) {
    state.asrBusy = true;
    updateMicState();
    showRecOverlay('processing');
    try {
      const res = await fetch('/api/asr', {
        method: 'POST',
        headers: {
          'Content-Type': blob.type || 'application/octet-stream',
          'X-Lang': lang
        },
        body: blob
      });
      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore */ }
      if (token !== recToken) return;
      if (!res.ok) {
        let msg = (data && data.error) || t('asrFailed');
        if (res.status === 422) msg = t('asrNoSpeech');
        else if (state.lang === 'kk' && /[\u4e00-\u9fff]/.test(msg)) msg = t('asrFailed');
        throw new Error(msg);
      }
      const text = data && typeof data.text === 'string' ? data.text.trim() : '';
      if (!text) throw new Error(t('asrNoSpeech'));
      showRecOverlay('hide');
      state.asrBusy = false;
      updateMicState();
      sendMessage(text);
    } catch (err) {
      if (token !== recToken) return;
      showRecOverlay('hide');
      state.asrBusy = false;
      updateMicState();
      showToast((err && err.message) || t('asrFailed'));
    }
  }

  /* ------------------------------- i18n UI ------------------------------- */
  function applyLang() {
    const kk = state.lang === 'kk';
    document.documentElement.lang = kk ? 'kk' : 'zh-CN';
    document.documentElement.dir = kk ? 'rtl' : 'ltr';
    document.title = t('appName');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
    });
    document.querySelectorAll('.copy-label').forEach((el) => { el.textContent = t('copy'); });
    document.querySelectorAll('.copy-btn').forEach((el) => {
      el.setAttribute('aria-label', t('copy'));
      el.title = t('copy');
    });

    $('langBtn').textContent = t('switchLabel');
    $('langBtn').setAttribute('aria-label', t('switchLang'));
    $('langBtn').title = t('switchLang');
    $('dirGroup').setAttribute('aria-label', t('translateDirection'));

    updateDirButtons();
    updateTrResultLabel();
    renderTrResult();
    updateTrBtn();
    updateSendButton();
    updateHeaderClearButton();
    refreshSpeakLabels();
    updateMicState();
    $('micBtn').setAttribute('aria-label', t('asrHold'));
    $('micBtn').title = t('asrHold');
    if (!$('recOverlay').hidden) {
      if ($('recPanel').classList.contains('processing')) $('recStatus').textContent = t('recRecognizing');
      else if (rec.active) refreshRecOverlay();
    }
    $('trInput').setAttribute('placeholder', t('translatePlaceholder'));
    $('chatInput').setAttribute('placeholder', t('inputPlaceholder'));
  }

  /* ------------------------------- tabs ---------------------------------- */
  function updateHeaderClearButton() {
    const isChat = state.tab === 'chat';
    const label = isChat ? t('newChat') : t('clear');
    const btn = $('clearBtn');
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }

  function setTab(tab) {
    if (tab !== 'chat' && tab !== 'translate') return;
    state.tab = tab;
    const isChat = tab === 'chat';
    $('tabChat').classList.toggle('active', isChat);
    $('tabChat').setAttribute('aria-selected', String(isChat));
    $('tabTranslate').classList.toggle('active', !isChat);
    $('tabTranslate').setAttribute('aria-selected', String(!isChat));
    $('chatView').classList.toggle('active', isChat);
    $('translateView').classList.toggle('active', !isChat);
    updateHeaderClearButton();
    if (isChat) {
      requestAnimationFrame(() => scrollChatToBottom(false));
    } else {
      renderTrResult();
      updateTrBtn();
    }
  }

  /* ------------------------------- chat ---------------------------------- */
  function isNearBottom(threshold) {
    const sc = $('chatScroll');
    return sc.scrollHeight - sc.scrollTop - sc.clientHeight <= (threshold == null ? 140 : threshold);
  }

  function scrollChatToBottom(smooth) {
    const sc = $('chatScroll');
    sc.scrollTo({ top: sc.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }

  function typingEl() {
    const s = document.createElement('span');
    s.className = 'typing';
    s.setAttribute('aria-label', t('typing'));
    s.innerHTML = '<i></i><i></i><i></i>';
    return s;
  }

  function createMessageEl(msg) {
    if (msg.role === 'user') {
      const wrap = document.createElement('div');
      wrap.className = 'msg user';
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.dir = 'auto';
      bubble.textContent = msg.content;
      wrap.appendChild(bubble);
      return wrap;
    }

    const wrap = document.createElement('div');
    wrap.className = 'msg assistant';

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.innerHTML = ICON_SPARKLE;

    const body = document.createElement('div');
    body.className = 'msg-body';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.dir = 'auto';
    if (msg.content) {
      bubble.textContent = msg.content;
    } else {
      bubble.appendChild(typingEl());
    }
    body.appendChild(bubble);

    const tools = document.createElement('div');
    tools.className = 'msg-tools';

    const speak = document.createElement('button');
    speak.type = 'button';
    speak.className = 'speak-btn';
    speak.innerHTML = ICON_SPEAKER + '<span class="speak-label"></span>';
    speak.querySelector('.speak-label').textContent = t('ttsSpeak');
    speak.addEventListener('click', () => toggleSpeak(msg.content, speak));
    tools.appendChild(speak);

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy-btn';
    copy.setAttribute('aria-label', t('copy'));
    copy.title = t('copy');
    copy.innerHTML = ICON_COPY + '<span class="copy-label"></span>';
    copy.querySelector('.copy-label').textContent = t('copy');
    copy.addEventListener('click', () => copyText(msg.content));
    tools.appendChild(copy);
    tools.style.display = msg.content ? 'flex' : 'none';
    body.appendChild(tools);

    wrap.append(avatar, body);
    return wrap;
  }

  function renderMessagesFromState() {
    const box = $('messages');
    box.replaceChildren();
    for (const msg of state.messages) box.appendChild(createMessageEl(msg));
    updateEmptyState();
  }

  function updateEmptyState() {
    $('emptyState').classList.toggle('hidden', state.messages.length > 0);
  }

  function saveChat() {
    try {
      safeSet(STORAGE.chat, JSON.stringify(state.messages.slice(-40)));
    } catch (e) { /* ignore */ }
  }

  function loadChat() {
    try {
      const raw = safeGet(STORAGE.chat);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-40)
        .map((m) => ({ role: m.role, content: m.content.replace(/ۆ/g, 'و') }));
    } catch (e) {
      return [];
    }
  }

  function autoGrow() {
    const ta = $('chatInput');
    ta.style.height = 'auto';
    const max = 140;
    ta.style.height = Math.min(ta.scrollHeight, max) + 'px';
  }

  function updateSendButton() {
    const btn = $('sendBtn');
    btn.classList.toggle('stop', state.busy);
    btn.innerHTML = state.busy ? ICON_STOP : ICON_SEND;
    const label = state.busy ? t('stop') : t('send');
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.disabled = state.busy ? false : !$('chatInput').value.trim();
    updateMicState();
  }

  function finalizeAssistantEl(el, msg) {
    if (!el) return;
    const bubble = el.querySelector('.bubble');
    const tools = el.querySelector('.msg-tools');
    if (msg.content) {
      bubble.textContent = msg.content;
      tools.style.display = 'flex';
    } else {
      bubble.replaceChildren(typingEl());
      tools.style.display = 'none';
    }
  }

  async function sendMessage(rawText) {
    if (state.busy) return;
    const text = (rawText == null ? '' : String(rawText)).trim();
    if (!text) return;

    state.messages.push({ role: 'user', content: text });
    $('messages').appendChild(createMessageEl(state.messages[state.messages.length - 1]));
    updateEmptyState();

    $('chatInput').value = '';
    autoGrow();
    updateSendButton();

    const aMsg = { role: 'assistant', content: '' };
    state.messages.push(aMsg);
    const aEl = createMessageEl(aMsg);
    $('messages').appendChild(aEl);
    scrollChatToBottom(true);

    state.busy = true;
    updateSendButton();

    const controller = new AbortController();
    state.abort = controller;

    const bubbleEl = aEl.querySelector('.bubble');
    const payload = {
      lang: state.lang,
      messages: state.messages.slice(0, -1).slice(-20).map((m) => ({ role: m.role, content: m.content }))
    };

    try {
      await streamSSE('/api/chat', payload, controller.signal, (delta) => {
        const stick = isNearBottom(140);
        aMsg.content += delta;
        bubbleEl.textContent = aMsg.content;
        if (stick) scrollChatToBottom(false);
      });
    } catch (err) {
      if (!err || err.name !== 'AbortError') {
        showToast((err && err.message) || t('errorGeneric'));
      }
    } finally {
      state.busy = false;
      state.abort = null;
      updateSendButton();

      finalizeAssistantEl(aEl, aMsg);
      if (!aMsg.content) {
        const idx = state.messages.indexOf(aMsg);
        if (idx >= 0) state.messages.splice(idx, 1);
        aEl.remove();
      }
      updateEmptyState();
      saveChat();
      if (isNearBottom(160)) scrollChatToBottom(false);
    }
  }

  function clearChat() {
    stopTts();
    state.messages = [];
    $('messages').replaceChildren();
    safeRemove(STORAGE.chat);
    updateEmptyState();
    updateSendButton();
  }

  /* ------------------------------- SSE ----------------------------------- */
  async function streamSSE(url, payload, signal, onDelta) {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
        body: JSON.stringify(payload),
        signal
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      throw new Error(t('errorNetwork'));
    }

    if (!res.ok) {
      let msg = t('errorGeneric');
      try {
        const data = await res.json();
        if (data && data.error) msg = data.error;
      } catch (e) { /* ignore */ }
      throw new Error(msg);
    }
    if (!res.body) throw new Error(t('errorGeneric'));

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buf = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          line = line.trim();
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          let ev;
          try { ev = JSON.parse(data); } catch (e) { continue; }
          if (ev.error) throw new Error(ev.error);
          if (ev.delta) onDelta(ev.delta);
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      throw err;
    } finally {
      try { reader.releaseLock(); } catch (e) { /* ignore */ }
    }
  }

  /* ----------------------------- translate ------------------------------- */
  function updateDirButtons() {
    document.querySelectorAll('#dirGroup .seg').forEach((btn) => {
      const active = btn.dataset.dir === state.trDir;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function updateTrResultLabel() {
    $('trResultLabel').textContent = t(state.trDir === 'zh2kk' ? 'langKk' : 'langZh');
  }

  function renderTrResult() {
    const el = $('trResult');
    if (state.trResultText) {
      el.textContent = state.trResultText;
      el.classList.remove('empty');
    } else {
      el.textContent = t('resultPlaceholder');
      el.classList.add('empty');
    }
    $('trCopy').disabled = !state.trResultText;
    $('trSpeak').disabled = !state.trResultText;
  }

  function updateTrBtn() {
    const btn = $('trBtn');
    btn.textContent = state.trBusy ? t('stop') : t('translateBtn');
    btn.classList.toggle('stop', state.trBusy);
    btn.disabled = state.trBusy ? false : !$('trInput').value.trim();
  }

  async function doTranslate() {
    if (state.trBusy) return;
    const text = $('trInput').value.trim();
    if (!text) {
      showToast(t('translatePlaceholder'));
      return;
    }
    state.trBusy = true;
    state.trResultText = '';
    const job = ++state.trJob;
    renderTrResult();
    updateTrBtn();

    const controller = new AbortController();
    state.trAbort = controller;

    try {
      await streamSSE('/api/translate', { direction: state.trDir, text }, controller.signal, (delta) => {
        if (state.trJob !== job) return;
        state.trResultText += delta;
        renderTrResult();
      });
    } catch (err) {
      if (!err || err.name !== 'AbortError') {
        showToast((err && err.message) || t('errorGeneric'));
      }
    } finally {
      if (state.trJob === job) {
        state.trBusy = false;
        state.trAbort = null;
        renderTrResult();
        updateTrBtn();
      }
    }
  }

  /* ------------------------------- init ---------------------------------- */
  function bindEvents() {
    $('tabChat').addEventListener('click', () => setTab('chat'));
    $('tabTranslate').addEventListener('click', () => setTab('translate'));

    $('langBtn').addEventListener('click', () => {
      state.lang = state.lang === 'zh' ? 'kk' : 'zh';
      safeSet(STORAGE.lang, state.lang);
      applyLang();
    });

    $('clearBtn').addEventListener('click', () => {
      if (state.tab === 'chat') {
        if (!state.messages.length) return;
        if (!window.confirm(t('confirmClear'))) return;
        if (state.busy && state.abort) state.abort.abort();
        clearChat();
        $('chatInput').focus();
      } else {
        if (state.trBusy && state.trAbort) state.trAbort.abort();
        stopTts();
        state.trJob++;
        state.trResultText = '';
        $('trInput').value = '';
        safeRemove(STORAGE.input);
        renderTrResult();
        updateTrBtn();
      }
    });

    $('emptyState').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip || state.busy) return;
      sendMessage(t(chip.dataset.tip));
    });

    const chatInput = $('chatInput');
    chatInput.addEventListener('input', () => {
      autoGrow();
      updateSendButton();
    });
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!state.busy) sendMessage(chatInput.value);
      }
    });

    $('sendBtn').addEventListener('click', () => {
      if (state.busy) {
        if (state.abort) state.abort.abort();
        return;
      }
      sendMessage(chatInput.value);
    });

    // Push-to-talk, like WeChat: hold the mic button to record, release to send,
    // slide up to cancel.
    const micBtn = $('micBtn');
    micBtn.addEventListener('pointerdown', beginPress);
    micBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointermove', (e) => {
      if (!rec.active || e.pointerId !== rec.pointerId) return;
      const cancelNow = (rec.startY - e.clientY) > 60;
      if (cancelNow !== rec.cancel) {
        rec.cancel = cancelNow;
        refreshRecOverlay();
      }
    });
    const endPress = (e, forceCancel) => {
      if (!rec.active || e.pointerId !== rec.pointerId) return;
      finishPress(forceCancel || rec.cancel);
    };
    window.addEventListener('pointerup', (e) => endPress(e, false));
    window.addEventListener('pointercancel', (e) => endPress(e, true));
    window.addEventListener('blur', () => { if (rec.active) finishPress(true); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rec.active) finishPress(true);
    });

    const trInput = $('trInput');
    trInput.addEventListener('input', () => {
      updateTrBtn();
      safeSet(STORAGE.input, trInput.value);
    });

    $('dirGroup').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg');
      if (!btn) return;
      const dir = btn.dataset.dir;
      if (dir !== 'zh2kk' && dir !== 'kk2zh') return;
      if (state.trDir === dir) return;
      if (state.trBusy && state.trAbort) state.trAbort.abort();
      stopTts();
      state.trJob++;
      state.trDir = dir;
      safeSet(STORAGE.dir, dir);
      state.trResultText = '';
      updateDirButtons();
      updateTrResultLabel();
      renderTrResult();
      updateTrBtn();
    });

    $('trBtn').addEventListener('click', () => {
      if (state.trBusy) {
        if (state.trAbort) state.trAbort.abort();
        return;
      }
      doTranslate();
    });

    $('trClear').addEventListener('click', () => {
      if (state.trBusy && state.trAbort) state.trAbort.abort();
      stopTts();
      state.trJob++;
      state.trResultText = '';
      $('trInput').value = '';
      safeRemove(STORAGE.input);
      renderTrResult();
      updateTrBtn();
      $('trInput').focus();
    });

    $('trCopy').addEventListener('click', () => {
      if (state.trResultText) copyText(state.trResultText);
    });

    $('trSpeak').addEventListener('click', () => {
      if (state.trResultText) toggleSpeak(state.trResultText, $('trSpeak'));
    });
  }

  function init() {
    const savedLang = safeGet(STORAGE.lang);
    if (savedLang === 'kk' || savedLang === 'zh') {
      state.lang = savedLang;
    } else {
      state.lang = (navigator.language || '').toLowerCase().startsWith('kk') ? 'kk' : 'zh';
    }

    state.messages = loadChat();

    const savedDir = safeGet(STORAGE.dir);
    if (savedDir === 'zh2kk' || savedDir === 'kk2zh') state.trDir = savedDir;

    const savedInput = safeGet(STORAGE.input);
    if (typeof savedInput === 'string') $('trInput').value = savedInput.slice(0, 5000);

    bindEvents();
    applyLang();
    renderMessagesFromState();
    renderTrResult();
    updateDirButtons();
    updateTrBtn();
    updateSendButton();
    updateHeaderClearButton();
    autoGrow();

    if (state.messages.length) {
      requestAnimationFrame(() => scrollChatToBottom(false));
    }

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => { /* offline caching is optional */ });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
