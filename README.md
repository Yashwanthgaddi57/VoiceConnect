# Real-Time Voice Room Application

A production-grade voice chat application with dynamic, event-driven UI that updates in real-time.

## Features

- **Real-time Voice Communication**: WebRTC-based peer-to-peer audio streaming
- **Dynamic UI**: Instant visual updates for all room, participant, and connection events
- **Live Presence**: Real-time room list, participant tracking, join/leave animations
- **Speaking Indicators**: Visual feedback for active speakers
- **Connection State**: Live status badges (connecting, connected, reconnecting, failed)
- **Mute Controls**: Instant mute/unmute state synchronization
- **Optimistic UI**: Immediate feedback with backend reconciliation
- **Responsive Design**: Modern card-based layout with smooth transitions

## Tech Stack

- **Frontend**: React 18 with hooks, Vite, TailwindCSS
- **Backend**: Python FastAPI with async/await
- **Real-time**: WebSocket for signaling, WebRTC for audio
- **Auth**: JWT tokens
- **Database**: PostgreSQL
- **Runtime**: Docker Compose

## Architecture

```
┌─────────────┐         WebSocket         ┌─────────────┐
│   React     │◄─────Signaling/Events────►│   FastAPI   │
│   Frontend  │                            │   Backend   │
└──────┬──────┘                            └──────┬──────┘
       │                                          │
       │          WebRTC (P2P Audio)             │
       │◄────────────────────────────────────────┤
       │                                          │
       └──────────────────────────────────────►PostgreSQL
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local development)
- Python 3.11+ (for local development)

### 1. Clone and Setup

```bash
# Copy environment file
cp .env.example .env

# Review and update .env with your settings
```

### 2. Start with Docker Compose

```bash
# Build and start all services
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

### 3. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

### 4. Test Flow

1. Open browser and navigate to http://localhost:3000
2. Register a new account (username + password)
3. Login with your credentials
4. Create a new room or join an existing one
5. Open another browser window/tab (incognito mode)
6. Login with a different account
7. Join the same room
8. Grant microphone permissions
9. Observe real-time updates:
   - Participant joins/leaves
   - Speaking indicators
   - Mute state changes
   - Connection status
   - Room list updates

## Development Setup

### Backend Local Development

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Local Development

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Database Migrations

```bash
cd backend

# Create a new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1
```

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── api/              # API routes
│   │   ├── core/             # Configuration, security
│   │   ├── db/               # Database models, session
│   │   ├── schemas/          # Pydantic models
│   │   ├── services/         # Business logic
│   │   └── main.py           # FastAPI app
│   ├── alembic/              # Database migrations
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── contexts/         # React contexts
│   │   ├── hooks/            # Custom hooks
│   │   ├── services/         # API, WebSocket, WebRTC
│   │   ├── utils/            # Helpers
│   │   └── App.jsx           # Main app
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## WebSocket Events

### Client to Server

- `join_room`: Join a room
- `leave_room`: Leave current room
- `offer`: WebRTC offer
- `answer`: WebRTC answer
- `ice_candidate`: ICE candidate
- `mute_state`: Mute/unmute
- `speaking_state`: Speaking indicator
- `heartbeat`: Connection keepalive

### Server to Client

- `room_state`: Full room state
- `room_joined`: Confirmation of join
- `participant_joined`: New participant
- `participant_left`: Participant left
- `participant_muted`: Mute state change
- `participant_speaking`: Speaking state
- `offer`: WebRTC offer from peer
- `answer`: WebRTC answer from peer
- `ice_candidate`: ICE candidate from peer
- `connection_warning`: Connection issues
- `error`: Error messages

## UI Features

### Dynamic Real-Time Updates

- ✅ Live room list with automatic updates
- ✅ Animated participant join/leave
- ✅ Real-time speaking indicators with visual pulse
- ✅ Instant mute/unmute state changes
- ✅ Connection state badges (connecting, connected, reconnecting, failed)
- ✅ Microphone permission handling
- ✅ Optimistic UI updates
- ✅ Loading skeletons
- ✅ Empty states
- ✅ Reconnect banners
- ✅ Transient notifications
- ✅ Smooth transitions between views

### User Experience

- Card-based room discovery
- Animated participant tiles
- Sticky audio controls
- Responsive layout
- Modern, collaborative design
- Live interaction feedback

## Testing

### Manual Test Plan

1. **Authentication**
   - Register new user
   - Login with valid credentials
   - Login with invalid credentials
   - Token refresh

2. **Room Discovery**
   - View empty room list
   - View populated room list
   - Observe live room updates

3. **Room Creation**
   - Create room with valid name
   - Create room with duplicate name
   - Observe room appear in list

4. **Room Join**
   - Join empty room
   - Join room with participants
   - Observe participant list updates
   - Test maximum capacity

5. **Audio**
   - Grant microphone permission
   - Deny microphone permission
   - Mute/unmute microphone
   - Observe speaking indicators
   - Test audio quality

6. **Real-time Updates**
   - Participant joins (from another browser)
   - Participant leaves
   - Participant mutes
   - Speaking indicators
   - Connection state changes

7. **Connection Handling**
   - Network disconnect
   - Server restart
   - WebSocket reconnection
   - WebRTC reconnection

8. **Cleanup**
   - Leave room
   - Close browser tab
   - Refresh page
   - Verify cleanup on backend

## Production Considerations

### Security

- [ ] Use HTTPS in production
- [ ] Implement rate limiting
- [ ] Add CORS configuration
- [ ] Use secure JWT secrets
- [ ] Implement refresh token rotation
- [ ] Add input validation and sanitization
- [ ] Implement TURN server for NAT traversal

### Performance

- [ ] Add Redis for session management
- [ ] Implement connection pooling
- [ ] Add CDN for static assets
- [ ] Optimize bundle size
- [ ] Add service worker for offline support
- [ ] Implement lazy loading

### Monitoring

- [ ] Add logging aggregation (ELK, Datadog)
- [ ] Implement error tracking (Sentry)
- [ ] Add performance monitoring
- [ ] Track WebRTC quality metrics
- [ ] Monitor WebSocket connections

### Scalability

- [ ] Add horizontal scaling with load balancer
- [ ] Implement sticky sessions
- [ ] Add Redis pub/sub for multi-instance
- [ ] Consider SFU for large rooms
- [ ] Add database read replicas

## Troubleshooting

### Backend won't start

```bash
# Check logs
docker-compose logs backend

# Rebuild
docker-compose down
docker-compose up --build
```

### Frontend won't connect

1. Check VITE_API_URL in .env
2. Verify backend is running
3. Check CORS settings
4. Check browser console

### Audio not working

1. Grant microphone permissions
2. Check browser compatibility (Chrome, Firefox, Edge)
3. Test in HTTPS environment
4. Check WebRTC connection state
5. Review browser console for errors

### WebSocket disconnects

1. Check network stability
2. Verify heartbeat implementation
3. Check server logs
4. Test reconnection logic

## License

MIT

## Support

For issues and questions, please open a GitHub issue.
