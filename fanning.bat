@echo off
rem Atajo de "python fanning.py": busca Python solo.
rem   En la terminal:  .\fanning subir        (igual que: python fanning.py subir)
rem   Doble clic:      subir.bat o lote.bat
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 goto lanzador
if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" goto local
python fanning.py %*
exit /b %errorlevel%
:lanzador
py -3 fanning.py %*
exit /b %errorlevel%
:local
"%LOCALAPPDATA%\Programs\Python\Python313\python.exe" fanning.py %*
exit /b %errorlevel%
