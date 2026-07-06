# 🚀 Quick Deploy Guide - Get Your App Online in 10 Minutes!

## ⚡ Fastest Method: Render.com (One-Click Deploy)

### Prerequisites
- GitHub account
- Git installed on your computer

### Step-by-Step (10 minutes)

#### 1️⃣ Push to GitHub (2 minutes)

```bash
# Navigate to your project
cd "C:\Users\2830433\Desktop\Connects Website"

# Initialize git (if not done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - Voice Room App"

# Create a new repository on GitHub:
# Go to https://github.com/new
# Repository name: voice-room-app
# Make it Public or Private
# Don't initialize with README

# Add remote and push
git remote add origin https://github.com/YOUR-USERNAME/voice-room-app.git
git branch -M main
git push -u origin main
```

#### 2️⃣ Deploy on Render (8 minutes)

1. **Sign up/Login to Render**
   - Go to: https://render.com
   - Sign up with GitHub (click "Get Started")
   - Authorize Render to access your repositories

2. **Deploy with Blueprint** (Automatic!)
   - Click **"New +"** button (top right)
   - Select **"Blueprint"**
   - Choose **"Connect Repository"**
   - Find and select `voice-room-app`
   - Click **"Connect"**
   
3. **Render will automatically:**
   - Detect the `render.yaml` file
   - Create PostgreSQL database
   - Deploy backend API
   - Deploy frontend app
   - Configure all environment variables
   - Set up HTTPS and domains

4. **Wait for deployment** (5-8 minutes)
   - You'll see 3 services being created:
     - `voiceroom-db` (Database)
     - `voiceroom-backend` (API)
     - `voiceroom-frontend` (Web App)
   
5. **Access Your App!**
   - Click on `voiceroom-frontend`
   - Click the URL at the top (e.g., `https://voiceroom-frontend.onrender.com`)
   - **Your app is LIVE!** 🎉

#### 3️⃣ Test Your Live App

1. Open your app URL
2. Click **"Register"**
3. Create an account
4. Create a room
5. Open in another browser/device
6. Join the room and test audio!

---

## 🎯 Alternative: Manual Deploy on Render

If you prefer manual setup:

### A. Create Database

1. On Render Dashboard, click **"New +"** → **"PostgreSQL"**
2. Configure:
   - Name: `voiceroom-db`
   - Database: `voiceroom`
   - User: `voiceroom`
   - Region: Choose nearest to you
   - Plan: **Free**
3. Click **"Create Database"**
4. **Copy "Internal Database URL"** from the database page

### B. Deploy Backend

1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure:
   - **Name**: `voiceroom-backend`
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: 
     ```
     pip install -r requirements.txt && alembic upgrade head
     ```
   - **Start Command**: 
     ```
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
   - **Plan**: Free

4. Add **Environment Variables**:
   - `DATABASE_URL`: [Paste Internal Database URL]
   - `SECRET_KEY`: [Generate with `openssl rand -hex 32` in your terminal]
   - `ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `30`
   - `BACKEND_CORS_ORIGINS`: `["*"]` (will update after frontend deploy)

5. Click **"Create Web Service"**
6. Wait 5 minutes for build
7. **Copy backend URL** (e.g., `https://voiceroom-backend.onrender.com`)

### C. Deploy Frontend

1. Click **"New +"** → **"Static Site"**
2. Connect your GitHub repository
3. Configure:
   - **Name**: `voiceroom-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: 
     ```
     npm install && npm run build
     ```
   - **Publish Directory**: `dist`

4. Add **Environment Variables**:
   - `VITE_API_URL`: `https://voiceroom-backend.onrender.com`
   - `VITE_WS_URL`: `wss://voiceroom-backend.onrender.com`

5. Click **"Create Static Site"**
6. Wait 3 minutes for build
7. **Copy frontend URL** (e.g., `https://voiceroom-frontend.onrender.com`)

### D. Update Backend CORS

1. Go back to `voiceroom-backend` service
2. Click **"Environment"**
3. Update `BACKEND_CORS_ORIGINS`:
   ```
   ["https://voiceroom-frontend.onrender.com"]
   ```
4. Click **"Save Changes"**
5. Service will redeploy automatically

### ✅ Done! 

Your app is live at: `https://voiceroom-frontend.onrender.com`

---

## 🔥 Even Faster: Use Our Deploy Script

### On Windows:
```bash
deploy.bat
```

### On Mac/Linux:
```bash
chmod +x deploy.sh
./deploy.sh
```

Follow the prompts!

---

## 🆓 Free Tier Limitations

### Render Free Tier:
- ✅ 750 hours/month (enough for one app)
- ✅ Automatic HTTPS
- ✅ Custom domains supported
- ⚠️ Apps sleep after 15 min of inactivity (30-60 sec wake time)
- ⚠️ 512 MB RAM
- ⚠️ Database limited to 1GB

### Good For:
- Testing and demos
- Personal projects
- Small user base (< 50 concurrent users)

### Upgrade to Paid ($7/month per service):
- No sleep
- More RAM
- Better performance
- Priority support

---

## 🌐 Custom Domain Setup

### After deployment on Render:

1. Go to your frontend service
2. Click **"Settings"** → **"Custom Domain"**
3. Click **"Add Custom Domain"**
4. Enter your domain: `app.yourdomain.com`
5. Add DNS record to your domain provider:
   ```
   Type: CNAME
   Name: app
   Value: voiceroom-frontend.onrender.com
   TTL: 3600
   ```
6. Wait for DNS propagation (5-30 minutes)
7. Update `BACKEND_CORS_ORIGINS` with your custom domain
8. ✅ Access your app at: `https://app.yourdomain.com`

---

## 🔧 Environment Variables Reference

### Backend (`voiceroom-backend`):
| Variable | Value | Example |
|----------|-------|---------|
| `DATABASE_URL` | From database | `postgresql://user:pass@host/db` |
| `SECRET_KEY` | Random 32 chars | `a1b2c3d4e5f6...` (use `openssl rand -hex 32`) |
| `ALGORITHM` | Fixed | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Number | `30` |
| `BACKEND_CORS_ORIGINS` | JSON array | `["https://your-frontend.onrender.com"]` |

### Frontend (`voiceroom-frontend`):
| Variable | Value | Example |
|----------|-------|---------|
| `VITE_API_URL` | Backend URL | `https://voiceroom-backend.onrender.com` |
| `VITE_WS_URL` | Backend WebSocket | `wss://voiceroom-backend.onrender.com` |

---

## 🐛 Troubleshooting

### Issue: Frontend shows "Network Error"
**Solution**: 
1. Check if backend is awake (visit backend URL)
2. Verify `VITE_API_URL` is correct
3. Check `BACKEND_CORS_ORIGINS` includes frontend URL

### Issue: WebSocket connection failed
**Solution**: 
1. Ensure `VITE_WS_URL` starts with `wss://` (not `ws://`)
2. Check backend logs for WebSocket errors

### Issue: Database connection failed
**Solution**: 
1. Verify `DATABASE_URL` is correctly set
2. Check if database service is running
3. Ensure database and backend are in same region

### Issue: App is slow to load
**Solution**: 
- This is normal on free tier (apps sleep after 15 min)
- First request wakes the app (30-60 seconds)
- Upgrade to paid plan for always-on service

### Issue: Audio not working
**Solution**: 
1. Grant microphone permissions in browser
2. Ensure using HTTPS (required for microphone)
3. Try in Chrome/Firefox (best WebRTC support)

---

## 📊 Monitoring Your Deployment

### View Logs on Render:
1. Go to your service (backend or frontend)
2. Click **"Logs"** tab
3. See real-time logs

### Check Service Health:
1. Backend health: `https://your-backend.onrender.com/health`
2. API docs: `https://your-backend.onrender.com/docs`

---

## 🎓 Next Steps

After deployment:

1. ✅ **Test all features** with multiple users
2. ✅ **Set up custom domain** (optional)
3. ✅ **Configure TURN servers** for better WebRTC connectivity
4. ✅ **Enable monitoring and alerts**
5. ✅ **Set up database backups**
6. ✅ **Consider upgrading to paid plan** for production use

---

## 💡 Pro Tips

1. **Use Branch Deploys**: Push to `staging` branch for testing before `main`
2. **Environment Variables**: Never commit secrets to Git
3. **Database Backups**: Export database regularly
4. **Performance**: Monitor with Render's analytics
5. **Scaling**: Upgrade services independently as needed

---

## 📚 Resources

- **Render Documentation**: https://render.com/docs
- **FastAPI Docs**: https://fastapi.tiangolo.com
- **React Docs**: https://react.dev
- **WebRTC Guide**: https://webrtc.org/getting-started/overview

---

## 🎉 Congratulations!

Your Voice Room application is now live and accessible from anywhere in the world! 

**Share your app URL with friends and start voice chatting!** 🎤

Need help? Check `DEPLOYMENT_GUIDE.md` for detailed instructions.
