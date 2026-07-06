from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional


class RoomBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    max_participants: int = Field(default=10, ge=2, le=50)


class RoomCreate(RoomBase):
    pass


class RoomResponse(RoomBase):
    id: int
    creator_id: int
    is_active: bool
    created_at: datetime
    participant_count: int = 0
    
    class Config:
        from_attributes = True


class ParticipantResponse(BaseModel):
    user_id: int
    username: str
    session_id: str
    is_muted: bool
    is_speaking: bool
    is_video_on: bool = False
    is_screen_sharing: bool = False
    connection_state: str
    joined_at: datetime
    
    class Config:
        from_attributes = True


class RoomDetailResponse(RoomResponse):
    participants: List[ParticipantResponse] = []
    
    class Config:
        from_attributes = True
