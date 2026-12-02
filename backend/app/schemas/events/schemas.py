"""Schemas Pydantic: o "contrato" da API para eventos."""
import datetime as dt
from enum import StrEnum
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


class EventType(StrEnum):
    """Tipos aceitos. Alinhar com a US 2.1 e com o filtro da US 3.2."""

    LECTURE = "Palestra"
    WORKSHOP = "Workshop"
    HACKATHON = "Hackathon"
    OTHER = "Outro"


class EventUpdate(BaseModel):
    """Corpo do PUT /events/{id}: a representação completa dos campos editáveis."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    date: dt.date
    time: dt.time
    location: str = Field(min_length=1, max_length=200)
    event_type: EventType
    registration_link: HttpUrl

    @field_validator("registration_link")
    @classmethod
    def _validate_link_max_length(cls, value: HttpUrl) -> HttpUrl:
        if len(str(value)) > 500:
            raise ValueError("O link de inscrição deve ter no máximo 500 caracteres")
        return value


class EventCreate(EventUpdate):
    """Corpo do POST /events: todos os campos necessários para criar o evento."""


class EventRead(BaseModel):
    """Resposta da API. `from_attributes` permite montar a partir do model ORM."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    date: dt.date
    time: dt.time
    location: str
    event_type: EventType
    registration_link: str
    status: str
    origin: str


class AdminEventRead(EventRead):
    """Evento na listagem administrativa, com indicação de expiração (US 2.4)."""

    is_expired: bool = False


class FavoriteStatus(BaseModel):
    """Estado atual do favorito de um aluno anônimo para um evento."""

    model_config = ConfigDict(from_attributes=True)

    event_id: int
    is_favorited: bool
