# Quick Reference Guide

## 🚀 Quick Start Commands

### Start Application
```bash
# With Docker Compose (Recommended)
docker-compose up --build

# Or use the startup script
./start.sh        # Linux/Mac
start.bat         # Windows
```

### Access Points
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

### Stop Application
```bash
docker-compose down
```

### View Logs
```bash
docker-compose logs -f
docker-compose logs -f backend
docker-compose logs -f frontend
```

## 📁 Project Structure

```
voice-room-app/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API routes
│   │   ├── core/           # Config, security
│   │   ├── db/             # Database models
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── services/       # Business logic
│   │   └── main.py         # FastAPI app
│   ├── alembic/            # DB migrations
│   └── requirements.txt
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API, WS, WebRTC
│   │   ├── stores/        # Zustand stores
│   │   └── hooks/         # Custom hooks
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

## 🔧 Common Tasks

### Backend Tasks

```bash
# Enter backend container
docker-compose exec backend bash

# Create database migration
docker-compose exec backend alembic revision --autogenerate -m "description"

# Apply migrations
docker-compose exec backend alembic upgrade head

# Rollback migration
docker-compose exec backend alembic downgrade -1

# Python shell
docker-compose exec backend python

# Run tests
docker-compose exec backend pytest
```

### Frontend Tasks

```bash
# Enter frontend container
docker-compose exec frontend sh

# Install package
docker-compose exec frontend npm install package-name

# Build for production
docker-compose exec frontend npm run build

# Run linter
docker-compose exec frontend npm run lint
```

### Database Tasks

```bash
# PostgreSQL shell
docker-compose exec db psql -U voiceroom

# Backup database
docker-compose exec db pg_dump -U voiceroom voiceroom > backup.sql

# Restore database
cat backup.sql | docker-compose exec -T db psql -U voiceroom voiceroom

# View tables
docker-compose exec db psql -U voiceroom -d voiceroom -c "\dt"
```

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Rooms
- `GET /api/rooms` - List all rooms
- `GET /api/rooms/{id}` - Get room details
- `POST /api/rooms` - Create room
- `POST /api/rooms/{id}/join` - Join room
- `POST /api/rooms/{id}/leave` - Leave room

### WebSocket
- `WS /ws?token={jwt}` - WebSocket connection

## 📡 WebSocket Events

### Client → Server
| Event | Data | Description |
|-------|------|-------------|
| `join_room` | `{room_id}` | Join a room |
| `leave_room` | `{}` | Leave room |
| `offer` | `{target_user_id, signal}` | WebRTC offer |
| `answer` | `{target_user_id, signal}` | WebRTC answer |
| `ice_candidate` | `{target_user_id, signal}` | ICE candidate |
| `mute_state` | `{is_muted}` | Mute toggle |
| `speaking_state` | `{is_speaking}` | Speaking state |
| `heartbeat` | `{timestamp}` | Keepalive |

### Server → Client
| Event | Data | Description |
|-------|------|-------------|
| `connected` | `{session_id, user_id, username}` | Connected |
| `room_joined` | `{room_id, session_id}` | Joined room |
| `room_state` | `{room, participants[]}` | Full state |
| `participant_joined` | `{user_id, username, ...}` | New user |
| `participant_left` | `{user_id, session_id}` | User left |
| `participant_muted` | `{user_id, is_muted}` | Mute change |
| `participant_speaking` | `{user_id, is_speaking}` | Speaking |
| `offer/answer/ice_candidate` | `{from_user_id, signal}` | WebRTC |
| `error` | `{message}` | Error |

## 🎨 Key Components

### Frontend Components
- `LoginPage` - User login
- `RegisterPage` - User registration
- `LobbyPage` - Room list
- `RoomPage` - Active room
- `RoomCard` - Room display card
- `ParticipantCard` - User in room
- `ConnectionBadge` - Connection state
- `Toast` - Notifications

### Backend Services
- `AuthService` - Authentication
- `RoomService` - Room management
- `ConnectionManager` - WebSocket connections

## 🔐 Environment Variables

### Backend (.env)
```bash
DATABASE_URL=postgresql://user:pass@db:5432/voiceroom
SECRET_KEY=your-secret-key-32-chars-minimum
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
BACKEND_CORS_ORIGINS=["http://localhost:3000"]
```

### Frontend (.env)
```bash
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

## 🐛 Debugging

### Check Service Status
```bash
docker-compose ps
```

### View Service Logs
```bash
docker-compose logs backend
docker-compose logs frontend
docker-compose logs db
```

### Restart Service
```bash
docker-compose restart backend
docker-compose restart frontend
```

### Rebuild Service
```bash
docker-compose up -d --build backend
```

### Clean Restart
```bash
docker-compose down
docker-compose up --build
```

### Remove All Data
```bash
docker-compose down -v  # Removes volumes (DATABASE DELETED!)
```

## 🧪 Testing Flow

1. **Start application**: `docker-compose up --build`
2. **Open browser**: http://localhost:3000
3. **Register user**: Username + password
4. **Create room**: Click "Create Room"
5. **Open incognito**: Register second user
6. **Join room**: Both users join same room
7. **Grant mic**: Allow microphone access
8. **Test audio**: Speak and see indicators
9. **Test mute**: Toggle mute button
10. **Test leave**: Leave and observe cleanup

## 📊 Monitoring

### Check Backend Health
```bash
curl http://localhost:8000/health
```

### Check Database Connection
```bash
docker-compose exec db psql -U voiceroom -d voiceroom -c "SELECT 1"
```

### Monitor Resource Usage
```bash
docker stats
```

## 🚨 Common Issues

### Port Already in Use
```bash
# Find process using port
lsof -i :8000  # Mac/Linux
netstat -ano | findstr :8000  # Windows

# Kill process or change port in docker-compose.yml
```

### Database Connection Failed
```bash
# Wait for database to be ready
docker-compose restart backend

# Check database logs
docker-compose logs db
```

### Frontend Can't Connect
1. Check VITE_API_URL in .env
2. Verify backend is running: `docker-compose ps`
3. Check CORS settings in backend
4. Open browser console for errors

### WebSocket Connection Failed
1. Check WebSocket URL (ws:// not http://)
2. Verify JWT token is valid
3. Check browser console
4. Test with: `wscat -c ws://localhost:8000/ws?token=<token>`

### Microphone Not Working
1. Check browser permissions
2. Ensure HTTPS in production
3. Try different browser (Chrome recommended)
4. Check browser console for errors

## 🔄 Update Application

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose down
docker-compose up --build

# Apply migrations
docker-compose exec backend alembic upgrade head
```

## 📦 Production Checklist

- [ ] Generate secure SECRET_KEY: `openssl rand -hex 32`
- [ ] Set strong database password
- [ ] Configure CORS for production domain
- [ ] Use HTTPS (wss:// for WebSocket)
- [ ] Configure TURN servers for WebRTC
- [ ] Set up database backups
- [ ] Configure logging
- [ ] Set up monitoring
- [ ] Configure rate limiting
- [ ] Review security headers
- [ ] Test with production data

## 💡 Tips & Tricks

### Faster Development
```bash
# Use volume mounts for hot reload (already configured)
# Edit code and see changes instantly without rebuild
```

### Database Reset
```bash
# Complete reset (deletes all data)
docker-compose down -v
docker-compose up -d
```

### Run Backend Locally
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Run Frontend Locally
```bash
cd frontend
npm install
npm run dev
```

## 📚 Additional Resources

- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **React Docs**: https://react.dev/
- **WebRTC Guide**: https://webrtc.org/
- **Zustand**: https://github.com/pmndrs/zustand
- **TailwindCSS**: https://tailwindcss.com/

## 🆘 Getting Help

1. Check logs: `docker-compose logs`
2. Review console errors in browser (F12)
3. Check TEST_PLAN.md for scenarios
4. Review ARCHITECTURE.md for details
5. Open GitHub issue with logs and steps to reproduce

## ⚡ Performance Tips

### Frontend
- Use production build: `npm run build`
- Enable gzip compression
- Use CDN for static assets
- Implement code splitting

### Backend
- Increase worker count for uvicorn
- Use connection pooling (already enabled)
- Add Redis for caching
- Enable database query logging to find slow queries

### Database
- Create indexes on frequently queried fields
- Use read replicas for scaling
- Regular VACUUM and ANALYZE
- Monitor query performance

## 🎯 Key Features Quick Check

- ✅ Real-time room list updates (5s poll)
- ✅ Instant participant join/leave
- ✅ Live speaking indicators (<100ms)
- ✅ Mute/unmute synchronization
- ✅ Connection state badges
- ✅ Automatic reconnection
- ✅ WebRTC P2P audio
- ✅ Optimistic UI updates
- ✅ Toast notifications
- ✅ Animated UI transitions

## 🔢 Default Values

- **JWT Expiry**: 30 minutes
- **Max Room Participants**: 10 (configurable)
- **WebSocket Heartbeat**: 30 seconds
- **Reconnect Attempts**: 5 max
- **Reconnect Delay**: 2s × attempt number
- **Room List Poll**: 5 seconds
- **Speaking Detection**: 100ms intervals
- **Toast Duration**: 2-3 seconds
