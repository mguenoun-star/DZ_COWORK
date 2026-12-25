"""add_no_overlap_constraint

Revision ID: 202612_overlap
Revises: 
Create Date: 2026-12-25

Cette migration ajoute la contrainte CRITIQUE d'anti-chevauchement
pour empêcher deux réservations de se chevaucher sur la même salle.

Contrainte métier obligatoire du projet DZ-Cowork.
"""
from alembic import op


# revision identifiers, used by Alembic.
revision = '202612_overlap'
down_revision = '1bc8619fb68b'  # Migration initiale
branch_labels = None
depends_on = None


def upgrade() -> None:
    """
    Ajoute l'extension btree_gist et la contrainte d'exclusion
    pour empêcher les chevauchements de réservations.
    """
    # 1. Activer l'extension PostgreSQL btree_gist
    op.execute('CREATE EXTENSION IF NOT EXISTS btree_gist;')
    
    # 2. Créer la contrainte d'exclusion
    # Empêche deux réservations de se chevaucher sur la même salle
    # SAUF si l'une est ANNULEE
    op.execute('''
        ALTER TABLE reservations 
        ADD CONSTRAINT no_overlap_reservations 
        EXCLUDE USING gist (
            room_id WITH =,
            tsrange(start_at, end_at) WITH &&
        ) 
        WHERE (status != 'ANNULEE');
    ''')
    
    # 3. Ajouter un index pour améliorer les performances des recherches
    op.create_index(
        'idx_reservations_room_dates',
        'reservations',
        ['room_id', 'start_at', 'end_at']
    )


def downgrade() -> None:
    """Supprime la contrainte et l'index."""
    op.drop_index('idx_reservations_room_dates', 'reservations')
    op.execute('ALTER TABLE reservations DROP CONSTRAINT IF EXISTS no_overlap_reservations;')
    # Note: on ne supprime pas l'extension btree_gist car d'autres tables pourraient l'utiliser
