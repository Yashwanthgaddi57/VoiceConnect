from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.db.session import get_db
from app.schemas.room import RoomCreate, RoomResponse, RoomDetailResponse
from app.services.room_service import RoomService
from app.api.deps import get_current_user
from app.db.models import User

router = APIRouter()


@router.post("/", response_model=RoomResponse, status_code=status.HTTP_201_CREATED)
def create_room(
    room_data: RoomCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new room"""
    return RoomService.create_room(db, room_data, current_user.id)


@router.get("/", response_model=List[RoomResponse])
def get_rooms(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all active rooms"""
    return RoomService.get_rooms(db)


@router.get("/{room_id}", response_model=RoomDetailResponse)
def get_room_detail(
    room_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get room details with participants"""
    return RoomService.get_room_detail(db, room_id)


@router.post("/{room_id}/join", status_code=status.HTTP_200_OK)
def join_room(
    room_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Join a room"""
    RoomService.join_room(db, room_id, current_user.id)
    return {"message": "Joined room successfully"}


@router.post("/{room_id}/leave", status_code=status.HTTP_200_OK)
def leave_room(
    room_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Leave a room"""
    RoomService.leave_room(db, room_id, current_user.id)
    return {"message": "Left room successfully"}
