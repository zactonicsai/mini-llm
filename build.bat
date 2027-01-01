@echo off
rem BUILD (Windows): gets the text, makes tokens, and trains the model.
rem   build.bat          normal size, good for a laptop
rem   build.bat quick    one-minute test
rem   build.bat reel     the 12-layer size from the video (needs a strong graphics card)
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo The toolbox is missing. Run  .\setup.bat  first.
  exit /b 1
)
.venv\Scripts\python.exe code\step1_get_text.py || exit /b 1
.venv\Scripts\python.exe code\step2_tokenize.py || exit /b 1
.venv\Scripts\python.exe code\step5_train.py %* || exit /b 1
echo.
echo Build is done. Next, run:  .\run.bat
