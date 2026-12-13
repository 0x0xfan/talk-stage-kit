@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [talk-stage-kit] 正在启动本地透明动效工作台 (http://127.0.0.1:5177)...
start "" http://127.0.0.1:5177
node workbench\server.mjs
pause
