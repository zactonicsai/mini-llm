@echo off
rem SETUP (Windows): makes a private toolbox for this project and fills it. Run it once.
cd /d "%~dp0"
set "PYTHON=py -3"
%PYTHON% --version >nul 2>&1 || set "PYTHON=python"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if errorlevel 1 (
  echo I need Python 3.10 or newer. Get it at https://www.python.org/downloads/ and try again.
  exit /b 1
)
if not exist ".venv\Scripts\python.exe" %PYTHON% -m venv .venv || exit /b 1
echo Installing PyTorch. This is a big download, so it may take a few minutes...
.venv\Scripts\python.exe -m pip install --disable-pip-version-check --quiet -r requirements.txt || exit /b 1
.venv\Scripts\python.exe code\check_setup.py || exit /b 1
echo.
echo Setup is done. Next, run:  .\build.bat
