@echo off
title BOTFORGE TYCOON Local Server
echo Starting BOTFORGE TYCOON at http://127.0.0.1:4173 ...
start "" http://127.0.0.1:4173
if exist "C:\wamp64\bin\php\php8.3.28\php.exe" (
  "C:\wamp64\bin\php\php8.3.28\php.exe" -S 127.0.0.1:4173 -t "%~dp0"
) else (
  powershell -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
)
