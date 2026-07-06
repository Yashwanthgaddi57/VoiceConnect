from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status
from typing import List
from datetime import datetime
from app.db.models import Room, RoomMember, PresenceSession, User
from app.schemas.room import RoomCreate, RoomResponse, RoomDetailResponse, ParticipantResponse


class RoomService:
    @staticmethod
    def create_room(db: Session, room_data: RoomCreate, creator_id: int) -> Room:
        """Create a new room"""
        # Check if room name exists
        existing_room = db.query(Room).filter(Room.name == room_data.name).first()
        if existing_room:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Room name already exists"
            )
        
        # Create room
        db_room = Room(
            name=room_data.name,
            creator_id=creator_id,
            max_participants=room_data.max_participants,
            is_active=True
        )
        
        db.add(db_room)
        db.commit()
        db.refresh(db_room)
        
        return db_room
    
    @staticmethod
    def get_rooms(db: Session) -> List[RoomResponse]:
        """Get all active rooms with participant counts"""
        rooms = db.query(
            Room,
            func.count(PresenceSession.id).label('participant_count')
        ).outerjoin(
            PresenceSession,
            (PresenceSession.room_id == Room.id) & 
            (PresenceSession.disconnected_at.is_(None))
        ).filter(
            Room.is_active == True
        ).group_by(Room.id).all()
        
        return [
            RoomResponse(
                id=room.id,
                name=room.name,
                creator_id=room.creator_id,
                max_participants=room.max_participants,
                is_active=room.is_active,
                created_at=room.created_at,
                participant_count=count
            )
            for room, count in rooms
        ]
    
    @staticmethod
    def get_room_detail(db: Session, room_id: int) -> RoomDetailResponse:
        """Get room details with participants"""
        room = db.query(Room).filter(Room.id == room_id).first()
        
        if not room:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Room not found"
            )
        
        # Get active participants
        participants = db.query(
            PresenceSession, User
        ).join(
            User, PresenceSession.user_id == User.id
        ).filter(
            PresenceSession.room_id == room_id,
            PresenceSession.disconnected_at.is_(None)
        ).all()
        
        participant_responses = [
            ParticipantResponse(
                user_id=session.user_id,
                username=user.username,
                session_id=session.session_id,
                is_muted=session.is_muted,
                is_speaking=session.is_speaking,
                is_video_on=session.is_video_on,
                is_screen_sharing=session.is_screen_sharing,
                connection_state=session.connection_state,
                joined_at=session.connected_at
            )
            for session, user in participants
        ]
        
        return RoomDetailResponse(
            id=room.id,
            name=room.name,
            creator_id=room.creator_id,
            max_participants=room.max_participants,
            is_active=room.is_active,
            created_at=room.created_at,
            participant_count=len(participant_responses),
            participants=participant_responses
        )
    
    @staticmethod
    def join_room(db: Session, room_id: int, user_id: int) -> None:
        """Join a room"""
        room = db.query(Room).filter(Room.id == room_id).first()
        
        if not room:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Room not found"
            )
        
        # Check room capacity
        current_count = db.query(PresenceSession).filter(
            PresenceSession.room_id == room_id,
            PresenceSession.disconnected_at.is_(None)
        ).count()
        
        if current_count >= room.max_participants:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Room is full"
            )
        
        # Create or update room membership
        membership = db.query(RoomMember).filter(
            RoomMember.room_id == room_id,
            RoomMember.user_id == user_id,
            RoomMember.is_active == True
        ).first()
        
        if not membership:
            membership = RoomMember(
                room_id=room_id,
                user_id=user_id,
                is_active=True
            )
            db.add(membership)
            db.commit()
    
    @staticmethod
    def leave_room(db: Session, room_id: int, user_id: int) -> None:
        """Leave a room"""
        # Update membership
        membership = db.query(RoomMember).filter(
            RoomMember.room_id == room_id,
            RoomMember.user_id == user_id,
            RoomMember.is_active == True
        ).first()
        
        if membership:
            membership.is_active = False
            membership.left_at = datetime.utcnow()
            db.commit()
