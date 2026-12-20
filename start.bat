@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Qazaqsha AI

where python >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [!] Python 3 未安装。
  echo      请到 https://www.python.org/downloads/ 下载安装，安装时勾选 "Add python.exe to PATH"。
  echo.
  pause
  exit /b 1
)

python -c "import edge_tts, vosk, av, numpy" >nul 2>nul
if errorlevel 1 (
  echo 首次启动：正在安装语音组件（需要联网，约 1-2 分钟）...
  python -m pip install -r requirements.txt
)

if not exist "models\vosk-model-small-kz-0.15" (
  echo 正在下载哈萨克语语音识别模型（约 42 MB）...
  python tools\get_asr_model.py
)

python server.py
echo.
pause
