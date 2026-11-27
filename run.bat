@echo off
title LogicLab Pro
cd /d "%~dp0"
where javac >nul 2>nul
if errorlevel 1 (
  echo Java JDK was not found. Install a JDK and make sure java and javac are on PATH.
  pause
  exit /b 1
)
if not exist out mkdir out
echo Compiling LogicLab Pro...
javac -d out src\Main.java
if errorlevel 1 (
  echo Compilation failed. Check the error above.
  pause
  exit /b 1
)
echo.
echo Starting LogicLab Pro...
start "" http://localhost:8000
java -cp out Main
pause
