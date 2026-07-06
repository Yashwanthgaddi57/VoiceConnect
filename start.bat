@echo off
echo 🎙️  Voice Room Application - Quick Start
echo ========================================
echo.

REM Check if .env exists
if not exist .env (
    echo 📝 Creating .env file from .env.example...
    copy .env.example .env
    echo ✅ .env file created
    echo.
    echo ⚠️  Please review .env file and update SECRET_KEY before production use!
    echo.
)

echo 🐳 Starting Docker containers...
echo.

REM Start containers
docker-compose up --build -d

echo.
echo ⏳ Waiting for services to start...
timeout /t 10 /nobreak >nul

echo.
echo ✅ Application started successfully!
echo.
echo 📍 Access Points:
echo    Frontend:  http://localhost:3000
echo    Backend:   http://localhost:8000
echo    API Docs:  http://localhost:8000/docs
echo.
echo 🧪 To test the application:
echo    1. Open http://localhost:3000 in your browser
echo    2. Register a new account
echo    3. Create or join a room
echo    4. Open another browser/incognito window to test multi-user
echo.
echo 📋 View logs:
echo    docker-compose logs -f
echo.
echo 🛑 Stop application:
echo    docker-compose down
echo.
echo Happy voice chatting! 🎉
pause
