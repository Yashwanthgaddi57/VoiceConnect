import json
import logging
from typing import Dict, Set, Optional
from fastapi import WebSocket
from datetime import datetime
from sqlalchemy.orm import Session
from app.db.models import PresenceSession, User
import uuid

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        # Map of session_id -> WebSocket
        self.active_connections: Dict[str, WebSocket] = {}
        # Map of room_id -> Set of session_ids
        self.room_sessions: Dict[int, Set[str]] = {}
        # Map of session_id -> user_id
        self.session_users: Dict[str, int] = {}
        # Map of session_id -> room_id
        self.session_rooms: Dict[str, int] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int, db: Session) -> str:
        """Accept WebSocket connection and create session"""
        await websocket.accept()
        
        # Generate unique session ID
        session_id = str(uuid.uuid4())
        
        # Store connection
        self.active_connections[session_id] = websocket
        self.session_users[session_id] = user_id
        
        logger.info(f"User {user_id} connected with session {session_id}")
        
        return session_id
    
    def disconnect(self, session_id: str, db: Session):
        """Remove connection and clean up session"""
        if session_id in self.active_connections:
            del self.active_connections[session_id]
        
        # Get room and user info before cleanup
        room_id = self.session_rooms.get(session_id)
        user_id = self.session_users.get(session_id)
        
        # Remove from room tracking
        if room_id and room_id in self.room_sessions:
            self.room_sessions[room_id].discard(session_id)
            if not self.room_sessions[room_id]:
                del self.room_sessions[room_id]
        
        # Update database
        if session_id:
            presence = db.query(PresenceSession).filter(
                PresenceSession.session_id == session_id
            ).first()
            
            if presence:
                presence.disconnected_at = datetime.utcnow()
                presence.connection_state = "disconnected"
                db.commit()
        
        # Clean up tracking
        if session_id in self.session_users:
            del self.session_users[session_id]
        
        if session_id in self.session_rooms:
            del self.session_rooms[session_id]
        
        logger.info(f"Session {session_id} disconnected from room {room_id}")
    
    def join_room(self, session_id: str, room_id: int, db: Session) -> PresenceSession:
        """Add session to room"""
        user_id = self.session_users.get(session_id)
        
        if not user_id:
            raise ValueError("Invalid session")
        
        # Add to room tracking
        if room_id not in self.room_sessions:
            self.room_sessions[room_id] = set()
        
        self.room_sessions[room_id].add(session_id)
        self.session_rooms[session_id] = room_id
        
        # Create presence session in database
        presence = PresenceSession(
            user_id=user_id,
            room_id=room_id,
            session_id=session_id,
            connection_state="connected",
            is_muted=False,
            is_speaking=False,
            is_video_on=False,
            is_screen_sharing=False
        )
        
        db.add(presence)
        db.commit()
        db.refresh(presence)
        
        logger.info(f"User {user_id} joined room {room_id} with session {session_id}")
        
        return presence
    
    def leave_room(self, session_id: str, db: Session):
        """Remove session from room"""
        room_id = self.session_rooms.get(session_id)
        
        if room_id:
            # Remove from room tracking
            if room_id in self.room_sessions:
                self.room_sessions[room_id].discard(session_id)
                if not self.room_sessions[room_id]:
                    del self.room_sessions[room_id]
            
            # Update database
            presence = db.query(PresenceSession).filter(
                PresenceSession.session_id == session_id
            ).first()
            
            if presence:
                presence.disconnected_at = datetime.utcnow()
                presence.connection_state = "disconnected"
                db.commit()
            
            # Remove from session rooms
            del self.session_rooms[session_id]
            
            logger.info(f"Session {session_id} left room {room_id}")
    
    async def send_personal_message(self, message: dict, session_id: str):
        """Send message to specific session"""
        if session_id in self.active_connections:
            try:
                await self.active_connections[session_id].send_text(json.dumps(message))
            except Exception as e:
                logger.error(f"Error sending message to {session_id}: {e}")
    
    async def broadcast_to_room(self, message: dict, room_id: int, exclude_session: Optional[str] = None):
        """Broadcast message to all sessions in a room"""
        if room_id not in self.room_sessions:
            return
        
        sessions = self.room_sessions[room_id].copy()
        
        for session_id in sessions:
            if session_id != exclude_session:
                await self.send_personal_message(message, session_id)
    
    def get_room_sessions(self, room_id: int) -> Set[str]:
        """Get all session IDs in a room"""
        return self.room_sessions.get(room_id, set())
    
    def get_user_session(self, user_id: int) -> Optional[str]:
        """Get session ID for a user"""
        for session_id, uid in self.session_users.items():
            if uid == user_id:
                return session_id
        return None
    
    def update_heartbeat(self, session_id: str, db: Session):
        """Update last heartbeat timestamp"""
        presence = db.query(PresenceSession).filter(
            PresenceSession.session_id == session_id
        ).first()
        
        if presence:
            presence.last_heartbeat = datetime.utcnow()
            db.commit()
    
    def update_mute_state(self, session_id: str, is_muted: bool, db: Session):
        """Update mute state"""
        presence = db.query(PresenceSession).filter(
            PresenceSession.session_id == session_id
        ).first()
        
        if presence:
            presence.is_muted = is_muted
            db.commit()
    
    def update_speaking_state(self, session_id: str, is_speaking: bool, db: Session):
        """Update speaking state"""
        presence = db.query(PresenceSession).filter(
            PresenceSession.session_id == session_id
        ).first()
        
        if presence:
            presence.is_speaking = is_speaking
            db.commit()
    
    def update_video_state(self, session_id: str, is_video_on: bool, db: Session):
        """Update video state"""
        presence = db.query(PresenceSession).filter(
            PresenceSession.session_id == session_id
        ).first()
        
        if presence:
            presence.is_video_on = is_video_on
            db.commit()
            
    def update_screen_state(self, session_id: str, is_screen_sharing: bool, db: Session):
        """Update screen sharing state"""
        presence = db.query(PresenceSession).filter(
            PresenceSession.session_id == session_id
        ).first()
        
        if presence:
            presence.is_screen_sharing = is_screen_sharing
            db.commit()
    
    def get_participant_info(self, session_id: str, db: Session) -> Optional[dict]:
        """Get participant information"""
        presence = db.query(PresenceSession, User).join(
            User, PresenceSession.user_id == User.id
        ).filter(
            PresenceSession.session_id == session_id
        ).first()
        
        if not presence:
            return None
        
        session, user = presence
        
        return {
            "user_id": user.id,
            "username": user.username,
            "session_id": session.session_id,
            "is_muted": session.is_muted,
            "is_speaking": session.is_speaking,
            "is_video_on": session.is_video_on,
            "is_screen_sharing": session.is_screen_sharing,
            "connection_state": session.connection_state,
            "joined_at": session.connected_at.isoformat()
        }


# Global connection manager instance
connection_manager = ConnectionManager()
