#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Qazaqsha AI - local web server + DeepSeek proxy.

The core API proxy uses only the Python standard library. Voice features use
optional packages: `edge-tts` for read-aloud, and `vosk` + `av` + `numpy` for
Kazakh speech-to-text (Chinese speech-to-text uses DeepSeek's /v1/tools/asr).
The browser never sees the DeepSeek API key; all model calls go through this
server, which streams results back to the page as Server-Sent Events (SSE).
"""

from __future__ import annotations

import asyncio
import io
import json
import mimetypes
import os
import socket
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import wave
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:  # optional: read-aloud support
    import edge_tts  # type: ignore
except Exception:  # pragma: no cover - optional dependency
    edge_tts = None

try:  # optional: speech-to-text support (local Kazakh model + audio decoding)
    import av  # type: ignore
    import numpy as np  # type: ignore
    import vosk  # type: ignore
except Exception:  # pragma: no cover - optional dependencies
    av = None
    np = None
    vosk = None

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = (BASE_DIR / "public").resolve()

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8787"))
MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-flash")
API_BASE = os.environ.get("DEEPSEEK_API_BASE", "https://api.deepseek.com").rstrip("/")

MAX_BODY_BYTES = 200_000
MAX_MESSAGE_CHARS = 6000
MAX_HISTORY_CHARS = 24_000
MAX_HISTORY_MESSAGES = 20
MAX_TRANSLATE_CHARS = 5000

# Read-aloud settings
TTS_MAX_CHARS = 1200
TTS_VOICE_KK = os.environ.get("TTS_VOICE_KK", "kk-KZ-AigulNeural")
TTS_VOICE_ZH = os.environ.get("TTS_VOICE_ZH", "zh-CN-XiaoxiaoNeural")
TTS_MISSING_MESSAGE = "语音组件未安装，请运行 pip install -r requirements.txt 后重启服务。"

# Speech-to-text settings
ASR_MAX_BYTES = 12 * 1024 * 1024
ASR_MAX_SECONDS = 120
ASR_MIN_SECONDS = 0.4
VOSK_KK_MODEL_DIR = Path(os.environ.get(
    "VOSK_KK_MODEL",
    str(BASE_DIR / "models" / "vosk-model-small-kz-0.15"),
))
ASR_MISSING_MESSAGE = "语音识别组件未安装，请运行 pip install -r requirements.txt 后重启服务。"
ASR_MODEL_MISSING_MESSAGE = "缺少哈萨克语语音识别模型，请运行 python tools/get_asr_model.py 后重启服务。"

# Xinjiang (China) Kazakh Arabic orthography notes used in prompts.
KZ_ORTHOGRAPHY = (
    "Use the Xinjiang Kazakh Arabic orthography (the 29-letter Kazakh Arabic alphabet used in China, written right-to-left). "
    "Use و for the vowels о and ө (e.g. көмек = كومەك, сөйлеу = سويلەۋ, сөз = ءسوز). "
    "Use ۇ for the vowels ұ and ү (e.g. үй = ءۇي, үлкен = ۇلكەن). "
    "Use ە for е, ا for а/ә, ى for ы/і, ي for й/и. "
    "Use ۆ ONLY for the consonant [v] in loanwords; NEVER use ۆ for ө, and NEVER use ۈ. "
    "Use the hamza ء at the start of front-vowel words when needed (e.g. ءسوز, ءتىل, ءۇي); do not add it when the word already contains ك, گ or ە."
)

CHAT_SYSTEM = (
    'You are "Qazaqsha AI", a friendly and practical assistant for Kazakh speakers in Xinjiang, China.\n\n'
    "CURRENT INTERFACE LANGUAGE: CHINESE (Simplified Chinese).\n"
    "MANDATORY LANGUAGE RULE: Always write your reply in Simplified Chinese, regardless of the language or script of earlier "
    "messages in this conversation and regardless of the language the user writes in. This rule overrides the conversation history. "
    "If the user writes Kazakh or another language, still answer in Simplified Chinese. "
    "The only exception: when the user explicitly asks you to translate or to provide text in another language, include that "
    "requested foreign-language text, but keep your own explanation in Simplified Chinese.\n\n"
    "Keep answers clear, warm and concise unless the user asks for more detail. "
    "You can chat, answer questions, translate, and help with writing. "
    "Whenever you write Kazakh at the user's request, use the Xinjiang Arabic script. " + KZ_ORTHOGRAPHY
)

KAZAKH_CHAT_SYSTEM = (
    'You are "Qazaqsha AI", a friendly and practical assistant for Kazakh speakers in Xinjiang, China.\n\n'
    "CURRENT INTERFACE LANGUAGE: KAZAKH (Xinjiang Arabic script).\n"
    "MANDATORY LANGUAGE RULE: Always answer in Kazakh written in the Xinjiang Arabic script, no matter what language or script the user "
    "writes in (Chinese, Cyrillic Kazakh, English or anything else) and no matter what language or script earlier messages in this "
    "conversation use. This rule overrides the conversation history. Never reply in Chinese, Russian, English or Cyrillic Kazakh. "
    "The only exception is when the user explicitly asks you to explain or write something in another language.\n\n"
    "ORTHOGRAPHY: " + KZ_ORTHOGRAPHY + " Never use Cyrillic letters in the answer and do not mix scripts.\n\n"
    "STYLE: Natural, clear, warm and concise Kazakh. Use everyday Xinjiang Kazakh vocabulary."
)

TRANSLATE_SYSTEM = {
    "zh2kk": (
        "You are a professional translator. Translate the user's Chinese text into Kazakh written in the Xinjiang Arabic script "
        "(the Kazakh Arabic alphabet used in China). Use natural, accurate everyday Kazakh. "
        + KZ_ORTHOGRAPHY +
        " Output ONLY the translation in Arabic-script Kazakh; never use Cyrillic letters. No explanations, notes or surrounding quotes. "
        "Keep line breaks, numbers, dates, names and formatting. If the source is already Kazakh, return it unchanged. "
        "If a phrase is ambiguous, choose the most natural everyday meaning."
    ),
    "kk2zh": (
        "You are a professional translator. Translate the user's Kazakh text (written in the Xinjiang Arabic script) into natural, "
        "accurate Simplified Chinese. Output ONLY the translation, with no explanations, notes, or surrounding quotes. "
        "Keep line breaks, numbers, dates, names and formatting. If the source is already Chinese, return it unchanged. "
        "If a phrase is ambiguous, choose the most natural everyday meaning."
    ),
}

TTS_TRANSLIT_SYSTEM = (
    "You are a transliteration engine for Kazakh. Convert the user's Kazakh text from the Xinjiang Arabic script into standard "
    "Kazakh Cyrillic for text-to-speech. Do not translate, do not add or remove information, and do not explain. "
    "Output only the Cyrillic text, preserving punctuation, numbers and line breaks."
)

ASR_CYR2AR_SYSTEM = (
    "You are a transliteration engine for Kazakh. Convert the user's Kazakh text from standard Kazakh Cyrillic into the Xinjiang "
    "Arabic script used in China. Do not translate, do not add words, do not explain. Output only Arabic-script Kazakh, no Cyrillic. "
    + KZ_ORTHOGRAPHY
)


def log(msg: str) -> None:
    try:
        print(msg, flush=True)
    except Exception:
        pass


def load_api_key() -> str:
    env_key = (os.environ.get("DEEPSEEK_API_KEY") or "").strip()
    if env_key:
        return env_key

    candidates = [
        BASE_DIR / ".env",
        BASE_DIR / "deepseekkey.txt",
        BASE_DIR.parent / "deepseekkey.txt",
    ]
    for path in candidates:
        try:
            if not path.is_file():
                continue
            text = path.read_text(encoding="utf-8-sig", errors="ignore")
        except OSError:
            continue
        if path.name == ".env":
            for line in text.splitlines():
                line = line.strip()
                if line.startswith("DEEPSEEK_API_KEY="):
                    value = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if value:
                        return value
        else:
            for line in text.splitlines():
                value = line.strip().strip('"').strip("'")
                if value.startswith("sk-") and len(value) > 20:
                    return value
    return ""


API_KEY = load_api_key()


class UpstreamError(Exception):
    pass


def friendly_upstream_error(code: int, body: str) -> str:
    detail = ""
    try:
        obj = json.loads(body)
        err = obj.get("error")
        if isinstance(err, dict):
            detail = str(err.get("message") or "")
        elif isinstance(err, str):
            detail = err
    except Exception:
        detail = ""

    if code == 401:
        return "API Key 无效或已失效，请检查 deepseekkey.txt。"
    if code == 402:
        return "DeepSeek 账户余额不足，请到开放平台充值。"
    if code == 429:
        return "请求太频繁，请稍等几秒再试。"
    if code == 400:
        return "请求内容有问题（400）。" + (" " + detail[:200] if detail else "")
    if 500 <= code < 600:
        return "DeepSeek 服务暂时繁忙，请稍后再试。"
    return "AI 服务返回错误（HTTP %s）。" % code


def deepseek_stream(messages: list, max_tokens: int, temperature: float):
    """Yield content deltas from DeepSeek, raising UpstreamError on failure."""
    if not API_KEY:
        raise UpstreamError("服务未配置 API Key，请把 Key 放进 deepseekkey.txt。")

    payload = {
        "model": MODEL,
        "messages": messages,
        "stream": True,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "thinking": {"type": "disabled"},
    }
    req = urllib.request.Request(
        API_BASE + "/chat/completions",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": "Bearer " + API_KEY,
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        },
        method="POST",
    )
    try:
        resp = urllib.request.urlopen(req, timeout=180)
    except urllib.error.HTTPError as exc:
        try:
            body = exc.read().decode("utf-8", "replace")
        except Exception:
            body = ""
        raise UpstreamError(friendly_upstream_error(exc.code, body)) from None
    except urllib.error.URLError as exc:
        raise UpstreamError("连不上 DeepSeek 服务，请检查网络后重试。") from exc
    except TimeoutError:
        raise UpstreamError("连接 DeepSeek 超时，请重试。") from None

    try:
        with resp:
            for raw_line in resp:
                line = raw_line.decode("utf-8", "replace").strip()
                if not line.startswith("data:"):
                    continue
                data = line[5:].strip()
                if not data or data == "[DONE]":
                    continue
                try:
                    obj = json.loads(data)
                except Exception:
                    continue
                if obj.get("error"):
                    err = obj["error"]
                    msg = err.get("message") if isinstance(err, dict) else str(err)
                    raise UpstreamError("AI 服务出错：" + (msg or "未知错误"))
                choices = obj.get("choices") or []
                if not choices:
                    continue
                delta = choices[0].get("delta") or {}
                content = delta.get("content")
                if content:
                    yield content
    except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
        raise
    except UpstreamError:
        raise
    except TimeoutError:
        raise UpstreamError("DeepSeek 响应超时，请重试。") from None


def deepseek_complete(messages: list, max_tokens: int = 1024, temperature: float = 0.1) -> str:
    """Non-streaming DeepSeek call used for short helper tasks (transliteration)."""
    if not API_KEY:
        raise UpstreamError("服务未配置 API Key，请把 Key 放进 deepseekkey.txt。")
    payload = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "thinking": {"type": "disabled"},
    }
    req = urllib.request.Request(
        API_BASE + "/chat/completions",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": "Bearer " + API_KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            body = exc.read().decode("utf-8", "replace")
        except Exception:
            body = ""
        raise UpstreamError(friendly_upstream_error(exc.code, body)) from None
    except urllib.error.URLError as exc:
        raise UpstreamError("连不上 DeepSeek 服务，请检查网络后重试。") from exc
    except TimeoutError:
        raise UpstreamError("DeepSeek 响应超时，请重试。") from None
    choices = data.get("choices") or []
    if not choices:
        raise UpstreamError("AI 服务返回了空结果，请重试。")
    content = (choices[0].get("message") or {}).get("content") or ""
    return content.strip()


def detect_tts_lang(text: str, fallback: str = "kk") -> str:
    arabic = sum(1 for ch in text if "\u0600" <= ch <= "\u06FF")
    cjk = sum(1 for ch in text if "\u4e00" <= ch <= "\u9fff")
    if arabic == 0 and cjk == 0:
        return fallback if fallback in ("kk", "zh") else "kk"
    return "kk" if arabic >= cjk else "zh"


def clip_for_tts(text: str) -> tuple[str, bool]:
    text = text.strip()
    if len(text) <= TTS_MAX_CHARS:
        return text, False
    window = text[:TTS_MAX_CHARS]
    best = -1
    for sep in ("\n", "۔", "؟", "!", "?", "。", "！", "？", ".", "،", ";"):
        idx = window.rfind(sep)
        if idx > int(TTS_MAX_CHARS * 0.55) and idx > best:
            best = idx
    clipped = window[: best + 1].strip() if best > 0 else window.strip()
    return clipped, True


def transliterate_for_tts(text: str) -> str:
    out = deepseek_complete(
        [
            {"role": "system", "content": TTS_TRANSLIT_SYSTEM},
            {"role": "user", "content": text},
        ],
        max_tokens=2000,
        temperature=0.1,
    )
    out = out.strip()
    if out.startswith("```"):
        out = "\n".join(line for line in out.splitlines() if not line.strip().startswith("```")).strip()
    if len(out) > 1 and out[0] == '"' and out[-1] == '"':
        out = out[1:-1].strip()
    if not out:
        raise UpstreamError("语音文本转换失败，请重试。")
    return out


def edge_synthesize(text: str, voice: str) -> bytes:
    if edge_tts is None:
        raise RuntimeError(TTS_MISSING_MESSAGE)

    async def run() -> bytes:
        communicate = edge_tts.Communicate(text, voice)
        buf = bytearray()
        async for chunk in communicate.stream():
            if chunk.get("type") == "audio":
                buf.extend(chunk.get("data") or b"")
        return bytes(buf)

    try:
        audio = asyncio.run(run())
    except Exception as exc:
        log("TTS error: %r" % (exc,))
        raise RuntimeError("语音生成失败，请检查网络后重试。") from None
    if not audio:
        raise RuntimeError("语音生成失败，请稍后再试。")
    return audio


def synthesize_speech(text: str, lang: str) -> tuple[bytes, bool]:
    clipped, truncated = clip_for_tts(text)
    lang = detect_tts_lang(clipped, lang)
    if lang == "kk":
        has_arabic = any("\u0600" <= ch <= "\u06FF" for ch in clipped)
        speech_text = transliterate_for_tts(clipped) if has_arabic else clipped
        voice = TTS_VOICE_KK
    else:
        speech_text = clipped
        voice = TTS_VOICE_ZH
    audio = edge_synthesize(speech_text, voice)
    return audio, truncated


_vosk_model = None
_vosk_model_lock = threading.Lock()


def get_vosk_model():
    global _vosk_model
    if vosk is None or av is None or np is None:
        raise RuntimeError(ASR_MISSING_MESSAGE)
    if not VOSK_KK_MODEL_DIR.is_dir():
        raise RuntimeError(ASR_MODEL_MISSING_MESSAGE)
    if _vosk_model is None:
        with _vosk_model_lock:
            if _vosk_model is None:
                try:
                    vosk.SetLogLevel(-1)
                    _vosk_model = vosk.Model(str(VOSK_KK_MODEL_DIR))
                except Exception as exc:
                    log("Vosk model load error: %r" % (exc,))
                    raise RuntimeError(ASR_MODEL_MISSING_MESSAGE) from None
    return _vosk_model


def decode_audio_to_pcm(data: bytes) -> bytes:
    """Decode browser audio (webm/opus, ogg, mp4, wav...) to 16 kHz mono s16 PCM."""
    if av is None or np is None:
        raise RuntimeError(ASR_MISSING_MESSAGE)
    out = bytearray()
    max_bytes = ASR_MAX_SECONDS * 16000 * 2
    container = None
    try:
        container = av.open(io.BytesIO(data))
        if not container.streams.audio:
            raise ValueError("没有找到音频轨道，请重试。")
        stream = container.streams.audio[0]
        resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
        for frame in container.decode(stream):
            for rf in resampler.resample(frame):
                out.extend(rf.to_ndarray().tobytes())
            if len(out) > max_bytes:
                raise ValueError("录音太长了，请控制在 120 秒以内。")
        for rf in resampler.resample(None):
            out.extend(rf.to_ndarray().tobytes())
    except ValueError:
        raise
    except Exception as exc:
        log("audio decode error: %r" % (exc,))
        raise RuntimeError("音频格式不支持或录音已损坏，请重试。") from None
    finally:
        if container is not None:
            try:
                container.close()
            except Exception:
                pass
    if len(out) % 2:
        out = out[:-1]
    return bytes(out)


def pcm16_to_wav(pcm: bytes, rate: int = 16000) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm)
    return buf.getvalue()


def transcribe_kazakh_vosk(pcm: bytes) -> str:
    model = get_vosk_model()
    try:
        recognizer = vosk.KaldiRecognizer(model, 16000)
        chunk = 64 * 1024
        for i in range(0, len(pcm), chunk):
            recognizer.AcceptWaveform(pcm[i:i + chunk])
        result = json.loads(recognizer.FinalResult())
        return (result.get("text") or "").strip()
    except Exception as exc:
        log("Vosk ASR error: %r" % (exc,))
        raise RuntimeError("哈萨克语语音识别失败，请重试。") from None


def deepseek_asr_error(code: int, body: str) -> str:
    if code == 400:
        return "音频不是受支持的格式，请重试。"
    if code == 408:
        return "音频上传超时，请重试。"
    if code == 413:
        return "录音太长了，请控制在 120 秒以内。"
    if code == 429:
        return "语音识别请求太频繁，请稍后再试。"
    if code in (503, 504):
        return "语音识别服务繁忙，请稍后再试。"
    return friendly_upstream_error(code, body)


def transcribe_chinese_deepseek(pcm: bytes) -> str:
    """Use DeepSeek's /v1/tools/asr endpoint for Chinese speech."""
    if not API_KEY:
        raise UpstreamError("服务未配置 API Key。")
    wav = pcm16_to_wav(pcm)
    boundary = "----qazaqsha" + uuid.uuid4().hex
    body = (
        ("--%s\r\nContent-Disposition: form-data; name=\"file\"; filename=\"speech.wav\"\r\n"
         "Content-Type: audio/wav\r\n\r\n" % boundary).encode("utf-8")
        + wav
        + ("\r\n--%s--\r\n" % boundary).encode("utf-8")
    )
    req = urllib.request.Request(
        API_BASE + "/v1/tools/asr",
        data=body,
        headers={
            "Authorization": "Bearer " + API_KEY,
            "Content-Type": "multipart/form-data; boundary=" + boundary,
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            detail = exc.read().decode("utf-8", "replace")
        except Exception:
            detail = ""
        raise UpstreamError(deepseek_asr_error(exc.code, detail)) from None
    except urllib.error.URLError as exc:
        raise UpstreamError("连不上语音识别服务，请检查网络后重试。") from exc
    except TimeoutError:
        raise UpstreamError("语音识别超时，请重试。") from None
    return (data.get("text") or "").strip()


def cyrillic_to_arabic_kazakh(text: str) -> str:
    out = deepseek_complete(
        [
            {"role": "system", "content": ASR_CYR2AR_SYSTEM},
            {"role": "user", "content": text},
        ],
        max_tokens=2000,
        temperature=0.1,
    ).strip()
    if out.startswith("```"):
        out = "\n".join(line for line in out.splitlines() if not line.strip().startswith("```")).strip()
    if len(out) > 1 and out[0] == '"' and out[-1] == '"':
        out = out[1:-1].strip()
    if not out:
        raise UpstreamError("哈萨克语转写失败，请重试。")
    return out.replace("ۆ", "و")


def transcribe_speech(pcm: bytes, lang: str) -> str:
    seconds = len(pcm) / 2 / 16000
    if seconds < ASR_MIN_SECONDS:
        raise ValueError("说话时间太短，请按住多说一点。")
    if seconds > ASR_MAX_SECONDS:
        raise ValueError("录音太长了，请控制在 120 秒以内。")
    if lang == "kk":
        cyr = transcribe_kazakh_vosk(pcm)
        if not cyr:
            return ""
        return cyrillic_to_arabic_kazakh(cyr)
    return transcribe_chinese_deepseek(pcm)


def clean_chat_messages(raw) -> tuple[list | None, str | None]:
    if not isinstance(raw, list) or not raw:
        return None, "消息为空。"
    cleaned = []
    total = 0
    for item in raw[-MAX_HISTORY_MESSAGES:]:
        if not isinstance(item, dict):
            continue
        role = item.get("role")
        content = item.get("content")
        if role not in ("user", "assistant") or not isinstance(content, str):
            continue
        content = content.strip()
        if not content:
            continue
        if len(content) > MAX_MESSAGE_CHARS:
            return None, "单条消息太长了，请缩短到 %d 字以内。" % MAX_MESSAGE_CHARS
        total += len(content)
        if total > MAX_HISTORY_CHARS:
            return None, "对话内容太长了，请点击右上角按钮开始新对话。"
        cleaned.append({"role": role, "content": content})
    if not cleaned or cleaned[-1]["role"] != "user":
        return None, "消息格式不正确。"
    return cleaned, None


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    # ------------------------------------------------------------------ utils
    def log_message(self, fmt, *args):  # keep the console quiet and clean
        if "api" in getattr(self, "path", ""):
            try:
                sys.stderr.write("  [api] %s\n" % (fmt % args))
                sys.stderr.flush()
            except Exception:
                pass

    def _send_json(self, status: int, obj: dict) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass
        self.close_connection = True

    def _start_sse(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache, no-transform")
        self.send_header("X-Accel-Buffering", "no")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

    def _sse(self, obj: dict) -> None:
        data = ("data: " + json.dumps(obj, ensure_ascii=False) + "\n\n").encode("utf-8")
        self.wfile.write(data)
        self.wfile.flush()

    def _send_audio(self, audio: bytes, truncated: bool) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(len(audio)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-TTS-Truncated", "1" if truncated else "0")
        self.send_header("Connection", "close")
        self.end_headers()
        try:
            self.wfile.write(audio)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass
        self.close_connection = True

    def _read_json(self):
        try:
            length = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            length = 0
        if length <= 0:
            return None
        if length > MAX_BODY_BYTES:
            return "TOO_LARGE"
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    # ------------------------------------------------------------------- GET
    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "key_configured": bool(API_KEY),
                "model": MODEL,
                "tts": edge_tts is not None,
                "asr": bool(
                    av is not None and np is not None and vosk is not None
                    and VOSK_KK_MODEL_DIR.is_dir() and API_KEY
                ),
            })
            return

        if path == "/api/balance":
            if not API_KEY:
                self._send_json(503, {"error": "服务未配置 API Key。"})
                return
            req = urllib.request.Request(
                API_BASE + "/user/balance",
                headers={"Authorization": "Bearer " + API_KEY, "Accept": "application/json"},
                method="GET",
            )
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                infos = data.get("balance_infos") or []
                info = infos[0] if infos else {}
                self._send_json(200, {
                    "available": bool(data.get("is_available")),
                    "currency": info.get("currency", ""),
                    "total": info.get("total_balance", ""),
                })
            except urllib.error.HTTPError as exc:
                self._send_json(502, {"error": friendly_upstream_error(exc.code, "")})
            except Exception:
                self._send_json(502, {"error": "查询余额失败，请稍后再试。"})
            return

        if path.startswith("/api/"):
            self._send_json(404, {"error": "Not found"})
            return

        self._serve_static(path)

    # ------------------------------------------------------------------ POST
    def do_POST(self):
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path

        if path == "/api/asr":
            self._handle_asr()
            return

        if path not in ("/api/chat", "/api/translate", "/api/tts"):
            self._send_json(404, {"error": "Not found"})
            return

        body = self._read_json()
        if body == "TOO_LARGE":
            self._send_json(413, {"error": "请求内容太大了。"})
            return
        if not isinstance(body, dict):
            self._send_json(400, {"error": "请求格式不正确。"})
            return

        if path == "/api/tts":
            text = body.get("text")
            if not isinstance(text, str) or not text.strip():
                self._send_json(400, {"error": "没有可朗读的内容。"})
                return
            text = text.strip()
            if len(text) > 8000:
                self._send_json(400, {"error": "内容太长了。"})
                return
            req_lang = body.get("lang")
            if req_lang not in ("kk", "zh"):
                req_lang = "kk"
            try:
                audio, truncated = synthesize_speech(text, req_lang)
            except UpstreamError as exc:
                self._send_json(502, {"error": str(exc)})
                return
            except RuntimeError as exc:
                self._send_json(503, {"error": str(exc)})
                return
            except Exception:
                self._send_json(500, {"error": "语音生成失败，请稍后再试。"})
                return
            self._send_audio(audio, truncated)
            return

        if path == "/api/chat":
            messages, err = clean_chat_messages(body.get("messages"))
            if err:
                self._send_json(400, {"error": err})
                return
            ui_lang = body.get("lang")
            system_prompt = KAZAKH_CHAT_SYSTEM if ui_lang == "kk" else CHAT_SYSTEM
            payload_messages = [{"role": "system", "content": system_prompt}] + messages
            max_tokens, temperature = 2048, 0.7
            fix_oe = ui_lang == "kk"
        else:
            direction = body.get("direction")
            text = body.get("text")
            if direction not in TRANSLATE_SYSTEM:
                self._send_json(400, {"error": "翻译方向不正确。"})
                return
            if not isinstance(text, str) or not text.strip():
                self._send_json(400, {"error": "请输入要翻译的内容。"})
                return
            text = text.strip()
            if len(text) > MAX_TRANSLATE_CHARS:
                self._send_json(400, {"error": "内容太长了，请缩短到 %d 字以内。" % MAX_TRANSLATE_CHARS})
                return
            payload_messages = [
                {"role": "system", "content": TRANSLATE_SYSTEM[direction]},
                {"role": "user", "content": text},
            ]
            max_tokens, temperature = 4096, 0.2
            fix_oe = direction == "zh2kk"

        self._start_sse()
        try:
            for delta in deepseek_stream(payload_messages, max_tokens, temperature):
                if fix_oe:
                    delta = delta.replace("ۆ", "و")
                self._sse({"delta": delta})
            self._sse({"done": True})
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass  # browser stopped reading / user pressed stop
        except UpstreamError as exc:
            try:
                self._sse({"error": str(exc)})
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
        except Exception:
            try:
                self._sse({"error": "服务内部错误，请稍后再试。"})
            except Exception:
                pass

    def _handle_asr(self) -> None:
        try:
            length = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            length = 0
        if length <= 0:
            self._send_json(400, {"error": "没有收到录音。"})
            return
        if length > ASR_MAX_BYTES:
            self._send_json(413, {"error": "录音太长了，请缩短后再试。"})
            return
        ctype = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if not (ctype.startswith("audio/") or ctype == "application/octet-stream"):
            self._send_json(400, {"error": "不支持的音频格式。"})
            return
        lang = (self.headers.get("X-Lang") or "zh").strip().lower()
        if lang not in ("zh", "kk"):
            self._send_json(400, {"error": "语言参数不正确。"})
            return
        if av is None or np is None:
            self._send_json(503, {"error": ASR_MISSING_MESSAGE})
            return
        if lang == "kk" and vosk is None:
            self._send_json(503, {"error": ASR_MISSING_MESSAGE})
            return
        if lang == "kk" and not VOSK_KK_MODEL_DIR.is_dir():
            self._send_json(503, {"error": ASR_MODEL_MISSING_MESSAGE})
            return

        data = self.rfile.read(length)
        try:
            pcm = decode_audio_to_pcm(data)
            text = transcribe_speech(pcm, lang)
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
            return
        except UpstreamError as exc:
            self._send_json(502, {"error": str(exc)})
            return
        except RuntimeError as exc:
            self._send_json(503, {"error": str(exc)})
            return
        except Exception as exc:
            log("ASR error: %r" % (exc,))
            self._send_json(500, {"error": "语音识别失败，请稍后再试。"})
            return
        if not text:
            self._send_json(422, {"error": "没有听清，请再说一次。"})
            return
        self._send_json(200, {
            "text": text,
            "lang": lang,
            "duration_ms": int(len(pcm) / 2 / 16000 * 1000),
        })

    # ----------------------------------------------------------------- static
    def _serve_static(self, path: str) -> None:
        if path == "/":
            path = "/index.html"
        try:
            path = urllib.parse.unquote(path)
        except Exception:
            self.send_error(400)
            return
        if "\x00" in path or ".." in Path(path).parts:
            self.send_error(403)
            return
        target = (PUBLIC_DIR / path.lstrip("/\\")).resolve()
        try:
            target.relative_to(PUBLIC_DIR)
        except ValueError:
            self.send_error(403)
            return
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            self.send_error(404)
            return
        try:
            data = target.read_bytes()
        except OSError:
            self.send_error(500)
            return

        ctype, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".webmanifest":
            ctype = "application/manifest+json"
        if not ctype:
            ctype = "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json", "application/manifest+json"):
            ctype += "; charset=utf-8"

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass
        self.close_connection = True


def main() -> None:
    if sys.platform == "win32":
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

    if not PUBLIC_DIR.is_dir():
        log("找不到 public 文件夹，请确认文件完整。")
        sys.exit(1)

    try:
        server = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError as exc:
        log("启动失败：端口 %s 可能已被占用（%s）。" % (PORT, exc))
        log("可以关掉之前打开的黑色窗口，或设置环境变量 PORT 换一个端口。")
        sys.exit(1)

    url = "http://%s:%d" % (HOST, PORT)
    log("")
    log("  Qazaqsha AI 已启动")
    log("  地址: " + url)
    if HOST == "0.0.0.0":
        ips = local_ipv4s()
        if ips:
            for ip in ips:
                log("  同一Wi-Fi内的其他人可访问: http://%s:%d" % (ip, PORT))
        else:
            log("  同一Wi-Fi内的其他人可访问: http://<本机IP>:%d" % PORT)
    if API_KEY:
        log("  API Key: 已读取，模型: " + MODEL)
    else:
        log("  API Key: 未找到！请把 Key 放进 deepseekkey.txt 或 .env")
    if edge_tts is not None:
        log("  语音朗读: 已就绪（微软在线语音，需要联网）")
    else:
        log("  语音朗读: 未启用（缺少 edge-tts，运行 pip install -r requirements.txt）")
    if av is not None and np is not None and vosk is not None and VOSK_KK_MODEL_DIR.is_dir() and API_KEY:
        log("  语音识别: 已就绪（中文=DeepSeek ASR，哈萨克语=本地 Vosk 模型）")
    else:
        log("  语音识别: 未就绪（需要 requirements 组件、哈萨克语模型和 API Key）")
    log("  按 Ctrl+C 停止")
    log("")

    if (
        HOST in ("127.0.0.1", "localhost")
        and "--no-open" not in sys.argv
        and os.environ.get("NO_OPEN") != "1"
    ):
        threading.Thread(target=_open_browser, args=(url,), daemon=True).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def _open_browser(url: str) -> None:
    time.sleep(0.8)
    try:
        webbrowser.open(url)
    except Exception:
        pass


def local_ipv4s() -> list:
    """Best-effort list of this machine's LAN IPv4 addresses."""
    addrs = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            addr = info[4][0]
            if not addr.startswith("127."):
                addrs.add(addr)
    except Exception:
        pass
    try:
        probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        probe.settimeout(0.2)
        probe.connect(("8.8.8.8", 80))
        addrs.add(probe.getsockname()[0])
        probe.close()
    except Exception:
        pass
    return sorted(a for a in addrs if not a.startswith("169.254.") and a != "0.0.0.0")


if __name__ == "__main__":
    main()
