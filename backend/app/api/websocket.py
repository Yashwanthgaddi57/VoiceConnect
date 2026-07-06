from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.services.connection_manager import connection_manager
from app.services.room_service import RoomService
from app.core.security import decode_access_token
from app.db.models import User
import json
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
    db: Session = Depends(get_db)
):
    """WebSocket endpoint for real-time communication"""
    
    # Authenticate user
    payload = decode_access_token(token)
    if not payload:
        await websocket.close(code=1008, reason="Invalid token")
        return
    
    user_id = int(payload.get("sub"))
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        await websocket.close(code=1008, reason="User not found")
        return
    
    # Connect user
    session_id = await connection_manager.connect(websocket, user_id, db)
    
    try:
        # Send connection confirmation
        await websocket.send_text(json.dumps({
            "type": "connected",
            "data": {
                "session_id": session_id,
                "user_id": user_id,
                "username": user.username
            }
        }))
        
        # Main message loop
        while True:
            # Receive message
            data = await websocket.receive_text()
            message = json.loads(data)
            
            message_type = message.get("type")
            message_data = message.get("data", {})
            
            logger.info(f"Received {message_type} from session {session_id}")
            
            # Handle different message types
            if message_type == "join_room":
                await handle_join_room(session_id, message_data, db)
            
            elif message_type == "leave_room":
                await handle_leave_room(session_id, db)
            
            elif message_type == "offer":
                await handle_webrtc_signal(session_id, "offer", message_data, db)
            
            elif message_type == "answer":
                await handle_webrtc_signal(session_id, "answer", message_data, db)
            
            elif message_type == "ice_candidate":
                await handle_webrtc_signal(session_id, "ice_candidate", message_data, db)
            
            elif message_type == "mute_state":
                await handle_mute_state(session_id, message_data, db)
            
            elif message_type == "speaking_state":
                await handle_speaking_state(session_id, message_data, db)
            
            elif message_type == "video_state":
                await handle_video_state(session_id, message_data, db)
                
            elif message_type == "screen_state":
                await handle_screen_state(session_id, message_data, db)
            
            elif message_type == "heartbeat":
                connection_manager.update_heartbeat(session_id, db)
            
            else:
                logger.warning(f"Unknown message type: {message_type}")
    
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for session {session_id}")
        await handle_disconnect(session_id, db)
    
    except Exception as e:
        logger.error(f"WebSocket error for session {session_id}: {e}")
        await handle_disconnect(session_id, db)


async def handle_join_room(session_id: str, data: dict, db: Session):
    """Handle room join event"""
    room_id = data.get("room_id")
    
    try:
        # Join room
        presence = connection_manager.join_room(session_id, room_id, db)
        
        # Get participant info
        participant = connection_manager.get_participant_info(session_id, db)
        
        # Notify user of successful join
        await connection_manager.send_personal_message({
            "type": "room_joined",
            "data": {
                "room_id": room_id,
                "session_id": session_id
            }
        }, session_id)
        
        # Get room state with all participants
        room_detail = RoomService.get_room_detail(db, room_id)
        
        # Send full room state to joining user
        await connection_manager.send_personal_message({
            "type": "room_state",
            "data": {
                "room": {
                    "id": room_detail.id,
                    "name": room_detail.name,
                    "participant_count": room_detail.participant_count,
                    "max_participants": room_detail.max_participants
                },
                "participants": [
                    {
                        "user_id": p.user_id,
                        "username": p.username,
                        "session_id": p.session_id,
                        "is_muted": p.is_muted,
                        "is_speaking": p.is_speaking,
                        "is_video_on": p.is_video_on,
                        "is_screen_sharing": p.is_screen_sharing,
                        "connection_state": p.connection_state,
                        "joined_at": p.joined_at.isoformat()
                    }
                    for p in room_detail.participants
                ]
            }
        }, session_id)
        
        # Broadcast to others in room
        await connection_manager.broadcast_to_room({
            "type": "participant_joined",
            "data": participant
        }, room_id, exclude_session=session_id)
        
        logger.info(f"Session {session_id} joined room {room_id}")
    
    except Exception as e:
        logger.error(f"Error joining room: {e}")
        await connection_manager.send_personal_message({
            "type": "error",
            "data": {"message": str(e)}
        }, session_id)


async def handle_leave_room(session_id: str, db: Session):
    """Handle room leave event"""
    room_id = connection_manager.session_rooms.get(session_id)
    
    if not room_id:
        return
    
    user_id = connection_manager.session_users.get(session_id)
    
    # Leave room
    connection_manager.leave_room(session_id, db)
    
    # Broadcast to room
    await connection_manager.broadcast_to_room({
        "type": "participant_left",
        "data": {
            "user_id": user_id,
            "session_id": session_id
        }
    }, room_id)
    
    logger.info(f"Session {session_id} left room {room_id}")


async def handle_webrtc_signal(session_id: str, signal_type: str, data: dict, db: Session):
    """Handle WebRTC signaling messages"""
    target_user_id = data.get("target_user_id")
    signal = data.get("signal")
    
    if not target_user_id or not signal:
        return
    
    # Get sender info
    sender_id = connection_manager.session_users.get(session_id)
    
    # Find target session
    target_session = None
    for sid, uid in connection_manager.session_users.items():
        if uid == target_user_id:
            target_session = sid
            break
    
    if not target_session:
        logger.warning(f"Target user {target_user_id} not found")
        return
    
    # Forward signal to target
    await connection_manager.send_personal_message({
        "type": signal_type,
        "data": {
            "from_user_id": sender_id,
            "signal": signal
        }
    }, target_session)
    
    logger.info(f"Forwarded {signal_type} from {session_id} to {target_session}")


async def handle_mute_state(session_id: str, data: dict, db: Session):
    """Handle mute state change"""
    is_muted = data.get("is_muted", False)
    
    # Update state
    connection_manager.update_mute_state(session_id, is_muted, db)
    
    # Get room and user info
    room_id = connection_manager.session_rooms.get(session_id)
    user_id = connection_manager.session_users.get(session_id)
    
    if room_id:
        # Broadcast to room
        await connection_manager.broadcast_to_room({
            "type": "participant_muted",
            "data": {
                "user_id": user_id,
                "session_id": session_id,
                "is_muted": is_muted
            }
        }, room_id)
    
    logger.info(f"Session {session_id} mute state: {is_muted}")


async def handle_speaking_state(session_id: str, data: dict, db: Session):
    """Handle speaking state change"""
    is_speaking = data.get("is_speaking", False)
    
    # Update state
    connection_manager.update_speaking_state(session_id, is_speaking, db)
    
    # Get room and user info
    room_id = connection_manager.session_rooms.get(session_id)
    user_id = connection_manager.session_users.get(session_id)
    
    if room_id:
        # Broadcast to room
        await connection_manager.broadcast_to_room({
            "type": "participant_speaking",
            "data": {
                "user_id": user_id,
                "session_id": session_id,
                "is_speaking": is_speaking
            }
        }, room_id)


async def handle_video_state(session_id: str, data: dict, db: Session):
    """Handle video state change"""
    is_video_on = data.get("is_video_on", False)
    
    # Update state
    connection_manager.update_video_state(session_id, is_video_on, db)
    
    # Get room and user info
    room_id = connection_manager.session_rooms.get(session_id)
    user_id = connection_manager.session_users.get(session_id)
    
    if room_id:
        # Broadcast to room
        await connection_manager.broadcast_to_room({
            "type": "participant_video",
            "data": {
                "user_id": user_id,
                "session_id": session_id,
                "is_video_on": is_video_on
            }
        }, room_id)


async def handle_screen_state(session_id: str, data: dict, db: Session):
    """Handle screen sharing state change"""
    is_screen_sharing = data.get("is_screen_sharing", False)
    
    # Update state
    connection_manager.update_screen_state(session_id, is_screen_sharing, db)
    
    # Get room and user info
    room_id = connection_manager.session_rooms.get(session_id)
    user_id = connection_manager.session_users.get(session_id)
    
    if room_id:
        # Broadcast to room
        await connection_manager.broadcast_to_room({
            "type": "participant_screen",
            "data": {
                "user_id": user_id,
                "session_id": session_id,
                "is_screen_sharing": is_screen_sharing
            }
        }, room_id)


async def handle_disconnect(session_id: str, db: Session):
    """Handle WebSocket disconnect"""
    # Get room before disconnect
    room_id = connection_manager.session_rooms.get(session_id)
    user_id = connection_manager.session_users.get(session_id)
    
    # Disconnect
    connection_manager.disconnect(session_id, db)
    
    # Notify room if user was in one
    if room_id:
        await connection_manager.broadcast_to_room({
            "type": "participant_left",
            "data": {
                "user_id": user_id,
                "session_id": session_id
            }
        }, room_id)
    
    logger.info(f"Session {session_id} disconnected")
