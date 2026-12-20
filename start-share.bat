@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Qazaqsha AI - 同一Wi-Fi共享

set HOST=0.0.0.0
set PORT=8789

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

echo.
echo  正在启动「同一Wi-Fi共享」模式...
echo  - 电脑自己用： http://127.0.0.1:8789
echo  - 手机/其他电脑（必须连同一个 Wi-Fi）：打开下面显示的「同一Wi-Fi内的其他人可访问」地址
echo  - 第一次启动若弹出 Windows 防火墙提示，请勾选「专用网络」并点「允许访问」
echo  - 如果提示端口 8789 被占用：先把之前开着的共享窗口关掉
echo.
echo  （使用期间不要关闭这个窗口；不用了直接关掉即可）
echo.

python server.py --no-open
echo.
pause
