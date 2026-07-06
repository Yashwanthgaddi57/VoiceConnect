@echo off
echo ========================================
echo Voice Room Deployment Script
echo ========================================
echo.

REM Check if git is initialized
if not exist .git (
    echo Initializing Git repository...
    git init
    git add .
    git commit -m "Initial commit - Voice Room Application"
    echo Git repository initialized
    echo.
)

echo Choose your deployment platform:
echo.
echo 1^) Render.com ^(Recommended - Free tier, easiest^)
echo 2^) Vercel + Railway ^(Fast, free tier^)
echo 3^) DigitalOcean App Platform ^(Paid, reliable^)
echo 4^) Netlify + Railway ^(Alternative^)
echo.
set /p choice="Enter your choice (1-4): "

if "%choice%"=="1" goto render
if "%choice%"=="2" goto vercel
if "%choice%"=="3" goto digitalocean
if "%choice%"=="4" goto netlify
goto invalid

:render
echo.
echo Deploying to Render.com...
echo.
echo Steps to complete:
echo 1. Push your code to GitHub:
echo    git remote add origin https://github.com/YOUR-USERNAME/voice-room-app.git
echo    git push -u origin main
echo.
echo 2. Go to: https://render.com
echo 3. Click 'New +' - 'Blueprint'
echo 4. Connect your GitHub repo
echo 5. Render will automatically detect render.yaml and deploy everything!
echo.
echo render.yaml configuration is ready
echo.
echo Your app will be available at:
echo   Frontend: https://voiceroom-frontend.onrender.com
echo   Backend:  https://voiceroom-backend.onrender.com
goto end

:vercel
echo.
echo Deploying to Vercel + Railway...
echo.
echo STEP 1: Deploy Backend on Railway
echo -----------------------------------
echo 1. Go to: https://railway.app
echo 2. Click 'New Project' - 'Deploy from GitHub repo'
echo 3. Select your repository
echo 4. Click 'Add PostgreSQL' ^(creates database^)
echo 5. Add environment variables
echo.
echo STEP 2: Deploy Frontend on Vercel
echo ----------------------------------
echo 1. Go to: https://vercel.com
echo 2. Click 'Add New Project'
echo 3. Import your GitHub repository
echo 4. Set Root Directory: frontend
echo 5. Add environment variables
echo 6. Deploy!
echo.
echo vercel.json configuration is ready
goto end

:digitalocean
echo.
echo Deploying to DigitalOcean...
echo.
echo Steps:
echo 1. Go to: https://cloud.digitalocean.com
echo 2. Click 'Create' - 'Apps'
echo 3. Connect your GitHub repository
echo 4. Add Database: PostgreSQL ^(managed^)
echo 5. Add Backend Component ^(source: /backend^)
echo 6. Add Frontend Component ^(source: /frontend^)
echo 7. Configure environment variables
echo 8. Deploy!
goto end

:netlify
echo.
echo Deploying to Netlify + Railway...
echo.
echo STEP 1: Deploy Backend on Railway ^(same as Option 2^)
echo.
echo STEP 2: Deploy Frontend on Netlify
echo -----------------------------------
echo 1. Go to: https://netlify.com
echo 2. Click 'Add new site' - 'Import an existing project'
echo 3. Connect your GitHub repository
echo 4. Set Base directory: frontend
echo 5. Set Build command: npm install ^&^& npm run build
echo 6. Set Publish directory: frontend/dist
echo 7. Add environment variables
echo 8. Deploy!
echo.
echo netlify.toml configuration is ready
goto end

:invalid
echo Invalid choice. Exiting.
exit /b 1

:end
echo.
echo ========================================
echo Deployment Configuration Complete!
echo ========================================
echo.
echo For detailed instructions, see: DEPLOYMENT_GUIDE.md
echo.
echo Security Reminders:
echo   - Change SECRET_KEY in production
echo   - Use HTTPS/WSS ^(not HTTP/WS^)
echo   - Configure CORS properly
echo   - Set up TURN servers for WebRTC
echo.
echo After deployment, test:
echo   - User registration
echo   - Login
echo   - Room creation
echo   - Audio streaming
echo   - Speaking indicators
echo.
echo Happy deploying!
pause
