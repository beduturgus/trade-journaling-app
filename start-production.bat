@echo off
echo Building client...
cd client
call npm run build
if errorlevel 1 (
  echo Build failed. Aborting.
  pause
  exit /b 1
)
cd ..

echo Starting production server on port 6000...
set NODE_ENV=production
set PORT=6000
set DATA_DIR=%~dp0data\production
node server/index.js
