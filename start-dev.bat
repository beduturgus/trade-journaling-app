@echo off
echo Starting development server (API on port 5000, UI on port 3000)...
echo Open http://localhost:3000 in your browser.
echo.
start "Dev API Server" cmd /k "cd server && set PORT=5000 && node index.js"
timeout /t 2 /nobreak >nul
start "Dev UI (Vite)" cmd /k "cd client && npm run dev"
