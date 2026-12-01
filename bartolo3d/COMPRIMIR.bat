@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Bartolo 3D - Comprimir video
echo ==============================================
echo   Bartolo 3D - Version liviana del video
echo ==============================================
echo.
set "IN=%~1"
if "%IN%"=="" (
  for /f "delims=" %%f in ('dir /b /o-d "out\*.mp4" 2^>nul ^| findstr /v /i "_liviano"') do (
    set "IN=out\%%f"
    goto encontrado
  )
)
:encontrado
if "%IN%"=="" (
  echo [ERROR] No encuentro videos en la carpeta out. Renderiza primero.
  pause
  exit /b 1
)
set "SALIDA=%IN:.mp4=_liviano.mp4%"
echo Comprimiendo: %IN%
echo Queda en:     %SALIDA%
echo.
call npx remotion ffmpeg -y -i "%IN%" -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "%SALIDA%"
if errorlevel 1 (
  echo.
  echo [ERROR] No se pudo comprimir. Copia el mensaje de arriba y envialo a Claude.
  pause
  exit /b 1
)
echo.
echo Listo. Envia a Claude el archivo que termina en _liviano.mp4
start "" explorer /select,"%SALIDA%"
pause
