@echo off
start "QuickMonero" "%~dp0node_modules\electron\dist\electron.exe" --user-data-dir="%LOCALAPPDATA%\QuickMonero" "%~dp0."
