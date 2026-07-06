# Complete Web Hosting Guide for Voice Room Application

## 🚀 Quick Deployment Options

### Option 1: Render.com (Easiest - Free Tier Available) ⭐ RECOMMENDED

#### Step 1: Prepare Your Repository
```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial commit"

# Push to GitHub
git remote add origin https://github.com/yourusername/voice-room-app.git
git push -u origin main
```

#### Step 2: Deploy Database on Render
1. Go to [Render.com](https://render.com) and sign up
2. Click **"New +"** → **"PostgreSQL"**
3. Configure:
   - **Name**: `voiceroom-db`
   - **Database**: `voiceroom`
   - **User**: `voiceroom`
   - **Region**: Choose closest to your users
   - **Plan**: Free (or paid for better performance)
4. Click **"Create Database"**
5. **Copy the Internal Database URL** (starts with `postgres://`)

#### Step 3: Deploy Backend on Render
1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure:
   - **Name**: `voiceroom-backend`
   - **Region**: Same as database
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: 
     ```bash
     pip install -r requirements.txt && alembic upgrade head
     ```
   - **Start Command**: 
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
   - **Plan**: Free (or paid)

4. **Add Environment Variables**:
   - `DATABASE_URL`: (Paste the Internal Database URL from Step 2)
   - `SECRET_KEY`: Generate with `openssl rand -hex 32`
   - `ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `30`
   - `BACKEND_CORS_ORIGINS`: `["https://YOUR-FRONTEND-URL.onrender.com"]` (will update later)

5. Click **"Create Web Service"**
6. Wait for deployment (5-10 minutes)
7. **Copy your backend URL**: `https://voiceroom-backend.onrender.com`

#### Step 4: Deploy Frontend on Render
1. Click **"New +"** → **"Static Site"**
2. Connect your GitHub repository
3. Configure:
   - **Name**: `voiceroom-frontend`
   - **Branch**: `main`
   - **Root Directory**: `frontend`
   - **Build Command**: 
     ```bash
     npm install && npm run build
     ```
   - **Publish Directory**: `dist`

4. **Add Environment Variables**:
   - `VITE_API_URL`: `https://voiceroom-backend.onrender.com`
   - `VITE_WS_URL`: `wss://voiceroom-backend.onrender.com`

5. Click **"Create Static Site"**
6. **Copy your frontend URL**: `https://voiceroom-frontend.onrender.com`

#### Step 5: Update Backend CORS
1. Go back to your backend service
2. Update `BACKEND_CORS_ORIGINS` environment variable:
   ```
   ["https://voiceroom-frontend.onrender.com"]
   ```
3. Save and redeploy

#### ✅ Done! Your app is live at: `https://voiceroom-frontend.onrender.com`

---

### Option 2: Vercel (Frontend) + Railway (Backend)

#### Deploy Backend on Railway

1. Go to [Railway.app](https://railway.app) and sign up
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your repository
4. Click **"Add PostgreSQL"** (creates database automatically)
5. Configure backend service:
   - **Root Directory**: `backend`
   - Add environment variables:
     ```
     DATABASE_URL=${{Postgres.DATABASE_URL}}
     SECRET_KEY=<generate-with-openssl-rand-hex-32>
     ALGORITHM=HS256
     ACCESS_TOKEN_EXPIRE_MINUTES=30
     BACKEND_CORS_ORIGINS=["https://YOUR-APP.vercel.app"]
     ```
6. Add `railway.json` in backend folder:
```json
{
  "build": {
    "builder": "nixpacks"
  },
  "deploy": {
    "startCommand": "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT",
    "restartPolicyType": "on_failure",
    "restartPolicyMaxRetries": 10
  }
}
```
7. Copy your backend URL: `https://voiceroom-backend.up.railway.app`

#### Deploy Frontend on Vercel

1. Go to [Vercel.com](https://vercel.com) and sign up
2. Click **"Add New Project"**
3. Import your GitHub repository
4. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add **Environment Variables**:
   ```
   VITE_API_URL=https://voiceroom-backend.up.railway.app
   VITE_WS_URL=wss://voiceroom-backend.up.railway.app
   ```
6. Click **"Deploy"**
7. Copy your URL: `https://your-app.vercel.app`

8. Go back to Railway and update `BACKEND_CORS_ORIGINS` with your Vercel URL

#### ✅ Done! Your app is live at: `https://your-app.vercel.app`

---

### Option 3: AWS (Most Scalable)

#### Prerequisites
- AWS Account
- AWS CLI installed
- Docker installed

#### 1. Create RDS PostgreSQL Database

```bash
# Create database
aws rds create-db-instance \
  --db-instance-identifier voiceroom-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username voiceroom \
  --master-user-password <YOUR-PASSWORD> \
  --allocated-storage 20 \
  --vpc-security-group-ids sg-xxxxx \
  --publicly-accessible

# Wait for creation (5-10 minutes)
aws rds describe-db-instances --db-instance-identifier voiceroom-db
```

#### 2. Deploy Backend on Elastic Beanstalk

Create `Dockerrun.aws.json` in backend folder:
```json
{
  "AWSEBDockerrunVersion": "1",
  "Image": {
    "Name": "your-backend-image",
    "Update": "true"
  },
  "Ports": [
    {
      "ContainerPort": 8000
    }
  ]
}
```

Deploy:
```bash
cd backend
eb init -p docker voiceroom-backend
eb create voiceroom-backend-env
eb setenv DATABASE_URL=<RDS-URL> SECRET_KEY=<KEY> ALGORITHM=HS256
eb deploy
eb open
```

#### 3. Deploy Frontend on S3 + CloudFront

```bash
cd frontend
npm run build

# Create S3 bucket
aws s3 mb s3://voiceroom-frontend

# Upload build
aws s3 sync dist/ s3://voiceroom-frontend --acl public-read

# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name voiceroom-frontend.s3.amazonaws.com
```

---

### Option 4: DigitalOcean App Platform

1. Go to [DigitalOcean](https://www.digitalocean.com)
2. Click **"Create"** → **"Apps"**
3. Connect GitHub repository
4. **Add Database**: PostgreSQL (managed)
5. **Add Backend Component**:
   - Type: Web Service
   - Source Directory: `/backend`
   - Build Command: `pip install -r requirements.txt && alembic upgrade head`
   - Run Command: `uvicorn app.main:app --host 0.0.0.0 --port 8080`
   - HTTP Port: 8080
   - Environment Variables: DATABASE_URL, SECRET_KEY, etc.

6. **Add Frontend Component**:
   - Type: Static Site
   - Source Directory: `/frontend`
   - Build Command: `npm install && npm run build`
   - Output Directory: `dist`
   - Environment Variables: VITE_API_URL, VITE_WS_URL

7. Click **"Create Resources"**

---

### Option 5: Heroku (Classic Option)

#### Deploy Backend
```bash
cd backend
heroku create voiceroom-backend
heroku addons:create heroku-postgresql:mini
heroku config:set SECRET_KEY=$(openssl rand -hex 32)
heroku config:set ALGORITHM=HS256
heroku config:set ACCESS_TOKEN_EXPIRE_MINUTES=30

# Create Procfile
echo "web: alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port \$PORT" > Procfile

git init
git add .
git commit -m "Deploy backend"
git push heroku main
```

#### Deploy Frontend
```bash
cd frontend
heroku create voiceroom-frontend
heroku buildpacks:add heroku/nodejs

# Create static.json for serving
cat > static.json << EOF
{
  "root": "dist/",
  "clean_urls": true,
  "routes": {
    "/**": "index.html"
  }
}
EOF

# Update package.json
# Add: "heroku-postbuild": "npm run build"

heroku config:set VITE_API_URL=https://voiceroom-backend.herokuapp.com
heroku config:set VITE_WS_URL=wss://voiceroom-backend.herokuapp.com

git init
git add .
git commit -m "Deploy frontend"
git push heroku main
```

---

## 🔧 Important Configuration Changes for Production

### 1. Update Backend CORS

Edit `backend/app/core/config.py`:
```python
# In production, set this to your actual frontend domain
BACKEND_CORS_ORIGINS: str = '["https://yourdomain.com"]'
```

### 2. Enable HTTPS for WebSockets

Frontend will automatically use `wss://` (secure WebSocket) when `VITE_WS_URL` starts with `wss://`

### 3. Add TURN Servers for WebRTC

Edit `frontend/src/services/webrtc.js`:
```javascript
this.config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { 
      urls: 'turn:your-turn-server.com:3478',
      username: 'username',
      credential: 'password'
    }
  ],
}
```

**Free TURN Server Options:**
- **Metered.ca**: https://www.metered.ca/tools/openrelay/
- **Xirsys**: https://xirsys.com (Free tier available)

### 4. Environment Variables Checklist

**Backend:**
- ✅ `DATABASE_URL`
- ✅ `SECRET_KEY` (generate: `openssl rand -hex 32`)
- ✅ `ALGORITHM=HS256`
- ✅ `ACCESS_TOKEN_EXPIRE_MINUTES=30`
- ✅ `BACKEND_CORS_ORIGINS` (JSON array of frontend URLs)

**Frontend:**
- ✅ `VITE_API_URL` (backend URL with https://)
- ✅ `VITE_WS_URL` (backend URL with wss://)

---

## 🌐 Custom Domain Setup

### For Render.com:
1. Go to your service settings
2. Click **"Custom Domain"**
3. Add your domain: `app.yourdomain.com`
4. Update DNS records:
   ```
   Type: CNAME
   Name: app
   Value: voiceroom-frontend.onrender.com
   ```

### For Vercel:
1. Go to project settings
2. Click **"Domains"**
3. Add domain and follow DNS instructions

---

## 📊 Cost Comparison

| Platform | Database | Backend | Frontend | Total/Month |
|----------|----------|---------|----------|-------------|
| **Render** | Free | Free | Free | **$0** (with limitations) |
| Render Pro | $7 | $7 | $0 | **$14** |
| **Railway** | $5 | $5 | N/A | **$10** |
| **Vercel + Railway** | $5 | $5 | Free | **$10** |
| **DigitalOcean** | $15 | $5 | $0 | **$20** |
| **AWS** | $15+ | $10+ | $1+ | **$26+** |
| **Heroku** | $5 | $7 | $7 | **$19** |

---

## 🧪 Testing Your Deployment

After deployment, test these features:

1. ✅ **Open your frontend URL**
2. ✅ **Register a new account**
3. ✅ **Login successfully**
4. ✅ **Create a room**
5. ✅ **Open in incognito/another browser**
6. ✅ **Join the room with second user**
7. ✅ **Test microphone permissions**
8. ✅ **Test audio streaming between users**
9. ✅ **Test mute/unmute**
10. ✅ **Test speaking indicators**

---

## 🔒 Security Checklist for Production

- [ ] Change `SECRET_KEY` to a strong random value
- [ ] Use HTTPS everywhere (no HTTP)
- [ ] Use WSS for WebSockets (not WS)
- [ ] Set proper CORS origins (no wildcards)
- [ ] Enable database SSL connections
- [ ] Add rate limiting
- [ ] Set up monitoring and logging
- [ ] Configure TURN servers for WebRTC
- [ ] Regular database backups
- [ ] Use environment variables for all secrets

---

## 🎯 Recommended Quick Start

**For beginners**: Use **Render.com** (all in one platform, free tier)

**For production**: Use **Vercel + Railway** or **DigitalOcean App Platform**

**For enterprise**: Use **AWS** with full scalability

---

## 🚨 Troubleshooting

### Issue: WebSocket connection failed
**Solution**: Make sure you're using `wss://` not `ws://` in production

### Issue: CORS errors
**Solution**: Update `BACKEND_CORS_ORIGINS` with your exact frontend URL (including https://)

### Issue: Database connection failed
**Solution**: Check DATABASE_URL format and ensure database is accessible

### Issue: Audio not working
**Solution**: 
1. Ensure HTTPS is enabled (required for microphone access)
2. Configure TURN servers for WebRTC
3. Check browser permissions

---

## 📞 Support Resources

- **Render Docs**: https://render.com/docs
- **Railway Docs**: https://docs.railway.app
- **Vercel Docs**: https://vercel.com/docs
- **DigitalOcean Docs**: https://docs.digitalocean.com
- **AWS Docs**: https://docs.aws.amazon.com

Need help? Check the application logs on your hosting platform!
