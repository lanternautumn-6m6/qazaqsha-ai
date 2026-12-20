# -*- coding: utf-8 -*-
"""Download and extract the Vosk Kazakh small ASR model (for speech input).

Usage:  python tools/get_asr_model.py
"""
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "models"
DEST = MODEL_DIR / "vosk-model-small-kz-0.15"
URLS = [
    "https://hf-mirror.com/localstack/vosk-models/resolve/main/vosk-model-small-kz-0.15.zip",
    "https://alphacephei.com/vosk/models/vosk-model-small-kz-0.15.zip",
]


def main():
    if DEST.is_dir() and any(DEST.iterdir()):
        print("Model already present:", DEST)
        return
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    tmp = MODEL_DIR / "_vosk-small-kz.zip"
    last_error = None
    for url in URLS:
        try:
            print("Downloading:", url, flush=True)
            urllib.request.urlretrieve(url, tmp)
            print("Downloaded %.1f MB" % (tmp.stat().st_size / 1024 / 1024), flush=True)
            break
        except Exception as exc:
            last_error = exc
            print("Failed:", exc, flush=True)
    else:
        print("Could not download the model:", last_error)
        sys.exit(1)
    print("Extracting...", flush=True)
    with zipfile.ZipFile(tmp) as zf:
        zf.extractall(MODEL_DIR)
    try:
        tmp.unlink()
    except OSError:
        pass
    if DEST.is_dir():
        print("Done:", DEST)
    else:
        print("Extraction finished, but the expected folder was not found:", DEST)
        sys.exit(1)


if __name__ == "__main__":
    main()
