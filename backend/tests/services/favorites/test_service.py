"""Testes da camada de serviço de favoritos (US 6.1/6.2).

Cada teste espelha um cenário em Gherkin do critério de aceite. Nenhum
teste aqui toca um banco de verdade: os repositórios são mockados via
pytest-mock (fixture `mocker`).
"""
import uuid
from unittest.mock import MagicMock

import pytest

from app.services.events import service

ANONYMOUS_ID = uuid.UUID("11111111-1111-4111-8111-111111111111")


@pytest.fixture
def db():
    """Sessão falsa: o service só repassa `db` adiante — quem usaria a
    sessão de verdade (o repositório) está mockado em cada teste."""
    return MagicMock()


class TestFavoriteEvent:
    def test_favoritar_evento_existente_ainda_nao_favoritado(self, db, mocker):
        """Dado um evento existente ainda não favoritado, cria o favorito."""
        mocker.patch(
            "app.services.events.service.repository.get_by_id",
            return_value=MagicMock(id=1),
        )
        mocker.patch(
            "app.services.events.service.repository.get_favorite",
            return_value=None,
        )
        create_mock = mocker.patch(
            "app.services.events.service.repository.create_favorite"
        )

        result = service.favorite_event(db, ANONYMOUS_ID, event_id=1)

        create_mock.assert_called_once_with(db, ANONYMOUS_ID, 1)
        assert result.event_id == 1
        assert result.is_favorited is True

    def test_favoritar_evento_ja_favoritado_e_idempotente(self, db, mocker):
        """Dado um evento já favoritado, não cria duplicata e mantém o estado."""
        mocker.patch(
            "app.services.events.service.repository.get_by_id",
            return_value=MagicMock(id=1),
        )
        mocker.patch(
            "app.services.events.service.repository.get_favorite",
            return_value=MagicMock(),
        )
        create_mock = mocker.patch(
            "app.services.events.service.repository.create_favorite"
        )

        result = service.favorite_event(db, ANONYMOUS_ID, event_id=1)

        create_mock.assert_not_called()
        assert result.is_favorited is True

    def test_favoritar_evento_inexistente_levanta_erro(self, db, mocker):
        """Dado que o evento não existe, levanta EventNotFoundError."""
        mocker.patch(
            "app.services.events.service.repository.get_by_id",
            return_value=None,
        )
        create_mock = mocker.patch(
            "app.services.events.service.repository.create_favorite"
        )

        with pytest.raises(service.EventNotFoundError):
            service.favorite_event(db, ANONYMOUS_ID, event_id=999)

        create_mock.assert_not_called()


class TestUnfavoriteEvent:
    def test_desfavoritar_evento_favoritado(self, db, mocker):
        """Dado um evento favoritado, remove o favorito e retorna False."""
        existing = MagicMock()
        mocker.patch(
            "app.services.events.service.repository.get_favorite",
            return_value=existing,
        )
        delete_mock = mocker.patch(
            "app.services.events.service.repository.delete_favorite"
        )

        result = service.unfavorite_event(db, ANONYMOUS_ID, event_id=1)

        delete_mock.assert_called_once_with(db, existing)
        assert result.is_favorited is False

    def test_desfavoritar_evento_nao_favoritado_e_idempotente(self, db, mocker):
        """Dado um evento não favoritado, não remove nada e retorna False."""
        mocker.patch(
            "app.services.events.service.repository.get_favorite",
            return_value=None,
        )
        delete_mock = mocker.patch(
            "app.services.events.service.repository.delete_favorite"
        )

        result = service.unfavorite_event(db, ANONYMOUS_ID, event_id=1)

        delete_mock.assert_not_called()
        assert result.is_favorited is False
