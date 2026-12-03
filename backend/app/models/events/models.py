import datetime as dt  # noqa: F401
import uuid

from sqlalchemy import ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.database import Base
from app.models.event import Event  # noqa: F401


class Favorite(Base):
    """Tabela 'favorito' do database/001_schema.sql.

    A chave primária é composta (id_aluno, id_events): o par já é único, então
    não há coluna ``id`` nem ``created_at``. ``id_aluno`` é um UUID anônimo
    gerado no navegador (US 6.1/6.2), sem vínculo com a tabela ``usuario``.
    """

    __tablename__ = "favorito"

    anonymous_id: Mapped[uuid.UUID] = mapped_column("id_aluno", Uuid, primary_key=True)
    event_id: Mapped[int] = mapped_column(
        "id_events", ForeignKey("events.id_event", ondelete="CASCADE"), primary_key=True
    )
