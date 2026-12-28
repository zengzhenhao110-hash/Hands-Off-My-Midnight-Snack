@echo off
chcp 65001 >nul
cd /d "%~dp0"
set NODE_EXE=node
where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "NODE_EXE=C:\Program Files\nodejs\node.exe"
  ) else (
    echo 未检测到 Node.js，将直接用默认浏览器打开单文件版 preview_inline.html ...
    start "" "%~dp0preview_inline.html"
    exit /b 0
  )
)
echo 正在启动本地试玩服务器 http://127.0.0.1:8088/index.html ...
echo 如需带顶部调试栏的测试版，请访问 http://127.0.0.1:8088/preview.html
start /b "" cmd /c "timeout /t 2 /nobreak >nul & start \"\" http://127.0.0.1:8088/index.html"
"%NODE_EXE%" preview_server.js
