@echo off
cd /d "%~dp0"
where pythonw >nul 2>nul
if errorlevel 1 (
    echo Python was not found. Install it from https://www.python.org and tick "Add Python to PATH".
    pause
    exit /b 1
)
start "" pythonw server_control_panel.py
