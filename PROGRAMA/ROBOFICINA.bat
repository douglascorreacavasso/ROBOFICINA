@echo off
setlocal
rem Usa Python configurado, ambiente empacotado ou ambiente legado.
if defined ROBOFICINA_PYTHON (
  start "" "%ROBOFICINA_PYTHON%" "%~dp0main.py"
  exit /b
)
if exist "%~dp0nucleo\.venv\Scripts\pythonw.exe" (
  start "" "%~dp0nucleo\.venv\Scripts\pythonw.exe" "%~dp0main.py"
  exit /b
)
if defined ROBOFICINA_NUCLEO if exist "%ROBOFICINA_NUCLEO%\.venv\Scripts\pythonw.exe" (
  start "" "%ROBOFICINA_NUCLEO%\.venv\Scripts\pythonw.exe" "%~dp0main.py"
  exit /b
)
if exist "%~dp0..\..\_COMUM\_NUCLEO_ROBOS\.venv\Scripts\pythonw.exe" (
  start "" "%~dp0..\..\_COMUM\_NUCLEO_ROBOS\.venv\Scripts\pythonw.exe" "%~dp0main.py"
  exit /b
)
where python >nul 2>&1
if errorlevel 1 (
  echo Python nao localizado. Configure ROBOFICINA_PYTHON e ROBOFICINA_NUCLEO.
  pause
  exit /b 2
)
python "%~dp0main.py"
if errorlevel 1 pause
