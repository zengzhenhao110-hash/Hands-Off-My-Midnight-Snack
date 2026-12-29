@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "NODE_EXE="
where node >nul 2>nul && set "NODE_EXE=node"
if not defined NODE_EXE if exist "C:\Program Files\nodejs\node.exe" set "NODE_EXE=C:\Program Files\nodejs\node.exe"
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\node\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\node\node.exe"
if not defined NODE_EXE (
  echo [提示] 未检测到 Node.js，正在直接打开单文件版 preview_inline.html ...
  start "" "%~dp0preview_inline.html"
  exit /b 0
)
echo 正在启动《别动我的夜宵》本地试玩服务器 (http://127.0.0.1:8088/index.html)...
echo 调试版地址: http://127.0.0.1:8088/preview.html
"%NODE_EXE%" "%~dp0preview_server.js" --open
if errorlevel 1 (
  echo.
  echo [错误] 本地服务器启动失败，请按任意键退出。
  pause
)
