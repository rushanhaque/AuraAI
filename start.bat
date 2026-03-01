@echo off
set ELECTRON_RUN_AS_NODE=

REM Get the directory of this batch file without trailing backslash
set "APP_DIR=%~dp0"
set "APP_DIR=%APP_DIR:~0,-1%"

"%APP_DIR%\node_modules\electron\dist\electron.exe" "%APP_DIR%\main.js"
