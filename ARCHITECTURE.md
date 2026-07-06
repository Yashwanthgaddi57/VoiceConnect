# Architecture Documentation

## System Overview

This is a real-time voice chat application with a **dynamic, event-driven UI** that updates instantly based on WebSocket and WebRTC events.

## Technology Stack

### Frontend
- **React 18**: UI framework with hooks
- **Vite**: Build tool and dev server
- **TailwindCSS**: Utility-first styling
- **Zustand**: State management
- **Axios**: HTTP client
- **WebRTC**: Peer-to-peer audio streaming
- **WebSocket**: Real-time signaling

### Backend
- **FastAPI**: Async Python web framework
- **WebSocket**: Real-time bidirectional communication
- **SQLAlchemy**: ORM for database operations
- **PostgreSQL**: Relational database
- **JWT**: Authentication tokens
- **Alembic**: Database migrations

### Infrastructure
- **Docker**: Containerization
- **Docker Compose**: Multi-container orchestration
- **PostgreSQL**: Database container

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   React     │  │  WebSocket  │  │   WebRTC    │        │
│  │ Components  │  │   Client    │  │   Client    │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│         │                │                  │                │
│         │                │                  │                │
│         ▼                ▼                  ▼                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   Zustand   │  │ WS Service  │  │ RTC Service │        │
│  │   Stores    │  │             │  │             │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────┘
                           │
                  HTTP + WebSocket
                           │
┌─────────────────────────────────────────────────────────────┐
│                       Backend Layer                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │  FastAPI    │  │  WebSocket  │  │  Connection │        │
│  │   Routes    │  │   Handler   │  │   Manager   │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│         │                │                  │                │
│         ▼                ▼                  ▼                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │  Services   │  │Room Manager │  │  Presence   │        │
│  │  (Auth,     │  │             │  │  Tracking   │        │
│  │   Room)     │  │             │  │             │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│         │                │                  │                │
│         ▼                ▼                  ▼                │
│  ┌──────────────────────────────────────────────┐          │
│  │           SQLAlchemy ORM Layer               │          │
│  └──────────────────────────────────────────────┘          │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                     Database Layer                           │
│                  PostgreSQL Database                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │  users   │ │  rooms   │ │  room_   │ │ presence_│      │
│  │          │ │          │ │ members  │ │ sessions │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Authentication Flow

```
User → Login Page → POST /api/auth/login → JWT Token → Store in LocalStorage
                                                      ↓
                                        Set in Axios Headers
```

### 2. Room Discovery Flow

```
User → Lobby Page → GET /api/rooms → Display Room Cards
                         ↑
                         │
                    Poll every 5s (Real-time updates)
```

### 3. Join Room Flow

```
User Clicks Join
    ↓
POST /api/rooms/{id}/join (HTTP)
    ↓
Open WebSocket Connection
    ↓
WS: join_room → Backend validates → Create presence session
    ↓
WS: room_state → Frontend receives full room state
    ↓
Initiate WebRTC connections with all participants
    ↓
Exchange offers/answers/ICE candidates via WebSocket
    ↓
P2P audio streams established
    ↓
UI displays all participants with live states
```

### 4. Real-time State Updates

```
User Action (mute, speak, etc.)
    ↓
Update Local State (Optimistic UI)
    ↓
Send WS message to backend
    ↓
Backend broadcasts to room participants
    ↓
Other clients receive WS event
    ↓
Update UI immediately (animated)
```

## Component Architecture

### Frontend Components

```
App
├── Router
    ├── LoginPage
    ├── RegisterPage
    ├── LobbyPage
    │   ├── RoomCard (multiple)
    │   ├── Toast
    │   └── LoadingSkeleton
    └── RoomPage
        ├── Header
        │   └── ConnectionBadge
        ├── ParticipantList
        │   └── ParticipantCard (multiple)
        │       ├── Avatar (with speaking ring)
        │       ├── ConnectionBadge
        │       └── MuteIndicator
        ├── ControlBar (sticky)
        │   ├── MuteButton
        │   └── LeaveButton
        └── Toast
```

### State Management

**authStore** (Zustand + Persist):
- token
- user
- setAuth()
- clearAuth()

**roomStore** (Zustand):
- currentRoom
- participants (array)
- connectionState
- isMuted
- localStream
- Actions: setParticipants(), addParticipant(), updateParticipant(), etc.

### Service Layer

**api.js**: HTTP client with axios
- authAPI: register(), login(), getCurrentUser()
- roomAPI: getRooms(), createRoom(), joinRoom(), leaveRoom()

**websocket.js**: WebSocket client
- connect(), disconnect()
- send(), on(), off()
- Room actions: joinRoom(), leaveRoom()
- WebRTC signaling: sendOffer(), sendAnswer(), sendIceCandidate()
- State: updateMuteState(), updateSpeakingState()

**webrtc.js**: WebRTC peer connection manager
- getLocalStream()
- createPeerConnection()
- createOffer(), createAnswer()
- handleAnswer(), handleIceCandidate()
- toggleMute(), cleanup()

## Database Schema

### users
```sql
id: INTEGER (PK)
username: VARCHAR(50) UNIQUE
hashed_password: VARCHAR
created_at: TIMESTAMP
```

### rooms
```sql
id: INTEGER (PK)
name: VARCHAR(100) UNIQUE
creator_id: INTEGER (FK → users.id)
max_participants: INTEGER
is_active: BOOLEAN
created_at: TIMESTAMP
```

### room_members
```sql
id: INTEGER (PK)
room_id: INTEGER (FK → rooms.id)
user_id: INTEGER (FK → users.id)
joined_at: TIMESTAMP
left_at: TIMESTAMP
is_active: BOOLEAN
```

### presence_sessions
```sql
id: INTEGER (PK)
user_id: INTEGER (FK → users.id)
room_id: INTEGER (FK → rooms.id)
session_id: VARCHAR(100) UNIQUE
is_muted: BOOLEAN
is_speaking: BOOLEAN
connection_state: VARCHAR(20)
connected_at: TIMESTAMP
last_heartbeat: TIMESTAMP
disconnected_at: TIMESTAMP
```

## WebSocket Event Contract

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join_room` | `{ room_id: int }` | Join a room |
| `leave_room` | `{}` | Leave current room |
| `offer` | `{ target_user_id: int, signal: RTCSessionDescription }` | WebRTC offer |
| `answer` | `{ target_user_id: int, signal: RTCSessionDescription }` | WebRTC answer |
| `ice_candidate` | `{ target_user_id: int, signal: RTCIceCandidate }` | ICE candidate |
| `mute_state` | `{ is_muted: bool }` | Mute state change |
| `speaking_state` | `{ is_speaking: bool }` | Speaking state |
| `heartbeat` | `{ timestamp: float }` | Keep-alive |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `connected` | `{ session_id, user_id, username }` | Connection confirmed |
| `room_joined` | `{ room_id, session_id }` | Join confirmed |
| `room_state` | `{ room: {...}, participants: [...] }` | Full room state |
| `participant_joined` | `{ user_id, username, session_id, ... }` | New participant |
| `participant_left` | `{ user_id, session_id }` | Participant left |
| `participant_muted` | `{ user_id, session_id, is_muted }` | Mute state change |
| `participant_speaking` | `{ user_id, session_id, is_speaking }` | Speaking state |
| `offer` | `{ from_user_id, signal }` | WebRTC offer |
| `answer` | `{ from_user_id, signal }` | WebRTC answer |
| `ice_candidate` | `{ from_user_id, signal }` | ICE candidate |
| `error` | `{ message }` | Error message |

## Real-time Features Implementation

### 1. Live Room List
- Poll `/api/rooms` every 5 seconds
- Display with animated cards
- Show live participant counts
- Disable join if room is full

### 2. Dynamic Participant Presence
- WebSocket broadcasts `participant_joined` and `participant_left`
- UI adds/removes ParticipantCard with slide-up animation
- Toast notifications for join/leave events

### 3. Speaking Indicators
- Frontend uses Web Audio API to analyze audio levels
- Updates local UI with pulsing ring animation
- Sends `speaking_state` events to backend every 100ms
- Backend broadcasts to room participants
- Remote participants see speaking ring instantly

### 4. Mute State Synchronization
- User clicks mute button
- Optimistic update: button turns red immediately
- Send `mute_state` WebSocket event
- Backend updates database and broadcasts
- All participants see muted indicator (red icon)

### 5. Connection State Display
- Track connection states: disconnected, connecting, connected, reconnecting, failed
- Display with color-coded badges
- Show banner for reconnecting/failed states
- Automatic reconnection with exponential backoff

### 6. Optimistic UI Updates
- Mute/unmute: instant local feedback
- Join room: immediate redirect with loading state
- Speaking: no network delay for own indicator
- Reconcile with backend state on WebSocket events

### 7. Cleanup and Disconnect Handling
- Browser close: `beforeunload` event triggers cleanup
- WebSocket `onclose`: backend removes from room
- Broadcast `participant_left` to remaining users
- Close all peer connections
- Stop local media streams

## Security Considerations

1. **Authentication**: JWT tokens with expiration
2. **WebSocket Auth**: Token validated on connection
3. **Room Access**: Users must join before receiving room events
4. **Input Validation**: Pydantic schemas validate all inputs
5. **CORS**: Configured for allowed origins
6. **SQL Injection**: SQLAlchemy ORM prevents SQL injection
7. **Password Hashing**: Bcrypt with salt

## Performance Optimizations

1. **Database Indexing**: Indexes on foreign keys and frequently queried fields
2. **Connection Pooling**: SQLAlchemy connection pool
3. **WebSocket Heartbeat**: Keep connections alive, detect dead connections
4. **Optimistic UI**: Immediate feedback without waiting for server
5. **Lazy Loading**: Load room details only when needed
6. **WebRTC P2P**: Direct audio streams, no server relay

## Scalability Considerations

### Current Architecture (Single Instance)
- In-memory connection manager
- Single FastAPI process
- Direct PostgreSQL connection

### Scaling Recommendations

1. **Horizontal Scaling**:
   - Add Redis for shared state (connection manager, room sessions)
   - Use Redis pub/sub for WebSocket message broadcasting
   - Implement sticky sessions on load balancer

2. **Media Server**:
   - For large rooms (>10 participants), use SFU (Selective Forwarding Unit)
   - Options: Janus, Mediasoup, Jitsi Videobridge

3. **Database**:
   - Read replicas for room list queries
   - Connection pooling (already implemented)
   - Cache frequently accessed data (Redis)

4. **WebRTC**:
   - Deploy TURN servers for NAT traversal
   - Use cloud services (Twilio, Agora) for global reach

## Monitoring and Observability

Recommended additions:

1. **Logging**: Structured logging with correlation IDs
2. **Metrics**: Prometheus + Grafana
   - Active connections
   - Room count
   - Message throughput
   - WebRTC connection success rate
3. **Tracing**: OpenTelemetry for request tracing
4. **Alerting**: Alert on connection failures, high latency

## Development vs Production

### Development
- HTTP (ws://)
- Self-signed certificates
- Debug logging
- No rate limiting
- Single instance

### Production Checklist
- [ ] HTTPS (wss:// for WebSocket)
- [ ] Valid SSL certificates
- [ ] Production-grade secrets
- [ ] Rate limiting
- [ ] TURN servers configured
- [ ] Horizontal scaling with Redis
- [ ] Database backups
- [ ] Monitoring and alerting
- [ ] Error tracking (Sentry)
- [ ] CDN for static assets
- [ ] Load balancer with sticky sessions
