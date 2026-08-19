@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 24 is required to run the Local Alpha.
  echo Install Node.js 24 LTS, then double-click this file again.
  pause
  exit /b 1
)

for /f %%V in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%V
if not "%NODE_MAJOR%"=="24" (
  echo This repository targets Node.js 24. Detected Node.js major version %NODE_MAJOR%.
  echo Please switch to Node.js 24 before continuing.
  pause
  exit /b 1
)

where corepack >nul 2>nul
if errorlevel 1 (
  echo Corepack was not found in this Node.js installation.
  echo Install Corepack or pnpm 11, then run this launcher again.
  echo See: https://pnpm.io/installation
  pause
  exit /b 1
)

rem Do NOT run "corepack enable" here. On Windows installations under
rem C:\Program Files\nodejs, enabling shims may require elevated write access.
rem Calling pnpm through Corepack directly respects package.json#packageManager
rem without writing shims into the Node.js installation directory.
for /f "delims=" %%P in ('corepack pnpm --version') do set PNPM_VERSION=%%P
if not defined PNPM_VERSION goto :fail
echo Using pnpm %PNPM_VERSION% via Corepack.

if not exist node_modules (
  echo Installing workspace dependencies for the first run...
  call corepack pnpm install --no-frozen-lockfile
  if errorlevel 1 goto :fail
)

where ollama >nul 2>nul
if errorlevel 1 (
  echo.
  echo NOTE: Alpha.4.2 can import, run V0.2, and browse existing pattern evidence without Ollama.
  echo For V0.3-V0.5 personal analysis, install and start Ollama and pull a local model.
  echo The app will never fall back to a remote model silently.
  echo.
)

rem Do not invoke the root "alpha" package script here: that script intentionally
rem assumes a globally resolvable pnpm command. In the zero-admin Corepack path
rem there is no pnpm shim on PATH, so invoke the two workspace commands directly.
call corepack pnpm --filter @pbm/local-alpha... build
if errorlevel 1 goto :fail
call corepack pnpm --filter @pbm/local-alpha start
if errorlevel 1 goto :fail
exit /b 0

:fail
echo.
echo Local Alpha could not start. Review the error above.
pause
exit /b 1
