"""add video and screen sharing

Revision ID: 002
Revises: 001
Create Date: 2026-07-03 17:50:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '002'
down_revision = '001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('presence_sessions', sa.Column('is_video_on', sa.Boolean(), server_default='false', nullable=False))
    op.add_column('presence_sessions', sa.Column('is_screen_sharing', sa.Boolean(), server_default='false', nullable=False))


def downgrade() -> None:
    op.drop_column('presence_sessions', 'is_screen_sharing')
    op.drop_column('presence_sessions', 'is_video_on')
