"""initial schema

Revision ID: 001
Revises: 
Create Date: 2024-01-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create users table
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('username', sa.String(length=50), nullable=False),
        sa.Column('hashed_password', sa.String(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('username')
    )
    op.create_index('ix_users_username', 'users', ['username'])

    # Create rooms table
    op.create_table(
        'rooms',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('creator_id', sa.Integer(), nullable=False),
        sa.Column('max_participants', sa.Integer(), server_default='10', nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['creator_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name')
    )
    op.create_index('ix_rooms_name', 'rooms', ['name'])
    op.create_index('ix_rooms_is_active', 'rooms', ['is_active'])

    # Create room_members table
    op.create_table(
        'room_members',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('joined_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('left_at', sa.DateTime(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_room_members_room_id', 'room_members', ['room_id'])
    op.create_index('ix_room_members_user_id', 'room_members', ['user_id'])
    op.create_index('ix_room_members_is_active', 'room_members', ['is_active'])

    # Create presence_sessions table
    op.create_table(
        'presence_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('room_id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.String(length=100), nullable=False),
        sa.Column('is_muted', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('is_speaking', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('connection_state', sa.String(length=20), server_default='connecting', nullable=False),
        sa.Column('connected_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('last_heartbeat', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('disconnected_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_id')
    )
    op.create_index('ix_presence_sessions_user_id', 'presence_sessions', ['user_id'])
    op.create_index('ix_presence_sessions_room_id', 'presence_sessions', ['room_id'])
    op.create_index('ix_presence_sessions_session_id', 'presence_sessions', ['session_id'])


def downgrade() -> None:
    op.drop_table('presence_sessions')
    op.drop_table('room_members')
    op.drop_table('rooms')
    op.drop_table('users')
