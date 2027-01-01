@echo off
rem RUN (Windows): type to your model.
rem   run.bat                          chat style, type quit to stop
rem   run.bat "The teacher said"       write one story and stop
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo The toolbox is missing. Run  .\setup.bat  first.
  exit /b 1
)
.venv\Scripts\python.exe code\step6_generate.py %*
