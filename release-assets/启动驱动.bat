@echo off
chcp 65001 >nul
title VGN Flash 75 HE Pro Web Driver
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-server.ps1"
