from pydantic import BaseModel
from typing import Optional, Any, Dict


class WebSocketMessage(BaseModel):
    type: str
    data: Optional[Dict[str, Any]] = None


class JoinRoomMessage(BaseModel):
    room_id: int


class LeaveRoomMessage(BaseModel):
    pass


class WebRTCSignalMessage(BaseModel):
    target_user_id: int
    signal: Dict[str, Any]


class MuteStateMessage(BaseModel):
    is_muted: bool


class SpeakingStateMessage(BaseModel):
    is_speaking: bool


class HeartbeatMessage(BaseModel):
    timestamp: float
