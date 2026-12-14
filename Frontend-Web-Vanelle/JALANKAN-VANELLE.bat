@echo off
cd /d "%~dp0"
echo ====== VANELLE NEXT.JS ======
where node >nul 2>nul || (echo Node.js belum terpasang. & pause & exit /b 1)
if not exist node_modules (
  echo Memasang dependency...
  call npm install
  if errorlevel 1 (echo npm install gagal. Periksa koneksi internet. & pause & exit /b 1)
)
echo Buka http://localhost:3000 setelah server menyala.
call npm run dev
pause
