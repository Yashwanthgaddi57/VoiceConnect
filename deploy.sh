#!/bin/bash

echo "🚀 Voice Room Deployment Script"
echo "================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if git is initialized
if [ ! -d .git ]; then
    echo -e "${YELLOW}Initializing Git repository...${NC}"
    git init
    git add .
    git commit -m "Initial commit - Voice Room Application"
    echo -e "${GREEN}✓ Git repository initialized${NC}"
    echo ""
fi

# Deployment options
echo "Choose your deployment platform:"
echo ""
echo "1) 🟢 Render.com (Recommended - Free tier, easiest)"
echo "2) ⚡ Vercel + Railway (Fast, free tier)"
echo "3) 🔷 DigitalOcean App Platform (Paid, reliable)"
echo "4) 🟣 Heroku (Classic, paid)"
echo "5) 🌐 Netlify + Railway (Alternative)"
echo ""
read -p "Enter your choice (1-5): " choice

case $choice in
  1)
    echo ""
    echo -e "${BLUE}📦 Deploying to Render.com...${NC}"
    echo ""
    echo "Steps to complete:"
    echo "1. Push your code to GitHub:"
    echo "   ${GREEN}git remote add origin https://github.com/YOUR-USERNAME/voice-room-app.git${NC}"
    echo "   ${GREEN}git push -u origin main${NC}"
    echo ""
    echo "2. Go to: https://render.com"
    echo "3. Click 'New +' → 'Blueprint'"
    echo "4. Connect your GitHub repo"
    echo "5. Render will automatically detect render.yaml and deploy everything!"
    echo ""
    echo -e "${GREEN}✓ render.yaml configuration is ready${NC}"
    echo ""
    echo "Your app will be available at:"
    echo "  Frontend: https://voiceroom-frontend.onrender.com"
    echo "  Backend:  https://voiceroom-backend.onrender.com"
    ;;
  
  2)
    echo ""
    echo -e "${BLUE}⚡ Deploying to Vercel + Railway...${NC}"
    echo ""
    echo "STEP 1: Deploy Backend on Railway"
    echo "-----------------------------------"
    echo "1. Go to: https://railway.app"
    echo "2. Click 'New Project' → 'Deploy from GitHub repo'"
    echo "3. Select your repository"
    echo "4. Click 'Add PostgreSQL' (creates database)"
    echo "5. Add these environment variables:"
    echo "   DATABASE_URL=\${{Postgres.DATABASE_URL}}"
    echo "   SECRET_KEY=$(openssl rand -hex 32)"
    echo "   ALGORITHM=HS256"
    echo "   ACCESS_TOKEN_EXPIRE_MINUTES=30"
    echo "   BACKEND_CORS_ORIGINS=[\"https://YOUR-APP.vercel.app\"]"
    echo ""
    echo "STEP 2: Deploy Frontend on Vercel"
    echo "----------------------------------"
    echo "1. Go to: https://vercel.com"
    echo "2. Click 'Add New Project'"
    echo "3. Import your GitHub repository"
    echo "4. Set Root Directory: frontend"
    echo "5. Add environment variables:"
    echo "   VITE_API_URL=https://YOUR-RAILWAY-APP.up.railway.app"
    echo "   VITE_WS_URL=wss://YOUR-RAILWAY-APP.up.railway.app"
    echo "6. Deploy!"
    echo ""
    echo -e "${GREEN}✓ vercel.json configuration is ready${NC}"
    ;;
  
  3)
    echo ""
    echo -e "${BLUE}🔷 Deploying to DigitalOcean...${NC}"
    echo ""
    echo "Steps:"
    echo "1. Go to: https://cloud.digitalocean.com"
    echo "2. Click 'Create' → 'Apps'"
    echo "3. Connect your GitHub repository"
    echo "4. Add Database: PostgreSQL (managed)"
    echo "5. Add Backend Component:"
    echo "   - Source Directory: /backend"
    echo "   - Build: pip install -r requirements.txt && alembic upgrade head"
    echo "   - Run: uvicorn app.main:app --host 0.0.0.0 --port 8080"
    echo "6. Add Frontend Component:"
    echo "   - Source Directory: /frontend"
    echo "   - Build: npm install && npm run build"
    echo "   - Output: dist"
    echo "7. Configure environment variables"
    echo "8. Deploy!"
    ;;
  
  4)
    echo ""
    echo -e "${BLUE}🟣 Deploying to Heroku...${NC}"
    echo ""
    
    # Check if Heroku CLI is installed
    if ! command -v heroku &> /dev/null; then
        echo -e "${RED}Heroku CLI is not installed.${NC}"
        echo "Install from: https://devcenter.heroku.com/articles/heroku-cli"
        exit 1
    fi
    
    echo "Creating Heroku apps..."
    
    # Backend
    echo ""
    echo "Setting up backend..."
    cd backend
    heroku create voiceroom-backend-$(date +%s)
    heroku addons:create heroku-postgresql:mini
    heroku config:set SECRET_KEY=$(openssl rand -hex 32)
    heroku config:set ALGORITHM=HS256
    heroku config:set ACCESS_TOKEN_EXPIRE_MINUTES=30
    
    echo "web: alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port \$PORT" > Procfile
    
    git init
    git add .
    git commit -m "Deploy backend"
    git push heroku main
    
    BACKEND_URL=$(heroku info -s | grep web_url | cut -d= -f2)
    
    cd ..
    
    # Frontend
    echo ""
    echo "Setting up frontend..."
    cd frontend
    heroku create voiceroom-frontend-$(date +%s)
    heroku buildpacks:add heroku/nodejs
    
    heroku config:set VITE_API_URL=$BACKEND_URL
    heroku config:set VITE_WS_URL=${BACKEND_URL/https/wss}
    
    git init
    git add .
    git commit -m "Deploy frontend"
    git push heroku main
    
    cd ..
    
    echo ""
    echo -e "${GREEN}✓ Deployed to Heroku!${NC}"
    heroku open -a voiceroom-frontend-*
    ;;
  
  5)
    echo ""
    echo -e "${BLUE}🌐 Deploying to Netlify + Railway...${NC}"
    echo ""
    echo "STEP 1: Deploy Backend on Railway (same as Option 2)"
    echo ""
    echo "STEP 2: Deploy Frontend on Netlify"
    echo "-----------------------------------"
    echo "1. Go to: https://netlify.com"
    echo "2. Click 'Add new site' → 'Import an existing project'"
    echo "3. Connect your GitHub repository"
    echo "4. Set Base directory: frontend"
    echo "5. Set Build command: npm install && npm run build"
    echo "6. Set Publish directory: frontend/dist"
    echo "7. Add environment variables:"
    echo "   VITE_API_URL=https://YOUR-RAILWAY-APP.up.railway.app"
    echo "   VITE_WS_URL=wss://YOUR-RAILWAY-APP.up.railway.app"
    echo "8. Deploy!"
    echo ""
    echo -e "${GREEN}✓ netlify.toml configuration is ready${NC}"
    ;;
  
  *)
    echo -e "${RED}Invalid choice. Exiting.${NC}"
    exit 1
    ;;
esac

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Deployment Configuration Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "📚 For detailed instructions, see: DEPLOYMENT_GUIDE.md"
echo ""
echo "🔐 Security Reminders:"
echo "  - Change SECRET_KEY in production"
echo "  - Use HTTPS/WSS (not HTTP/WS)"
echo "  - Configure CORS properly"
echo "  - Set up TURN servers for WebRTC"
echo ""
echo "🧪 After deployment, test:"
echo "  ✓ User registration"
echo "  ✓ Login"
echo "  ✓ Room creation"
echo "  ✓ Audio streaming"
echo "  ✓ Speaking indicators"
echo ""
echo -e "${BLUE}Happy deploying! 🚀${NC}"
