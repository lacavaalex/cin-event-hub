import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import FavoriteButton from '../../../src/components/events/FavoriteButton';
import { useFavorites } from '../../../src/hooks/useFavorites';

vi.mock('../../../src/hooks/useFavorites');

const EVENT = { id: 1, title: 'Evento' };
const toggleFavorite = vi.fn();

function mockFavorites({ favorited = false, status = 'success' } = {}) {
  useFavorites.mockReturnValue({
    isFavorited: vi.fn(() => favorited),
    toggleFavorite,
    status,
  });
}

describe('FavoriteButton (US 6.1)', () => {
  beforeEach(() => {
    toggleFavorite.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  test('mostra o estado inicial e favorita via API ao clicar', async () => {
    toggleFavorite.mockResolvedValueOnce(true);
    mockFavorites({ favorited: false });

    render(<FavoriteButton eventId={1} event={EVENT} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(button);

    await waitFor(() => expect(toggleFavorite).toHaveBeenCalledWith(1, EVENT));
  });

  test('desfavorita quando o evento já está salvo', async () => {
    toggleFavorite.mockResolvedValueOnce(false);
    mockFavorites({ favorited: true });

    render(<FavoriteButton eventId={1} event={EVENT} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(button);

    await waitFor(() => expect(toggleFavorite).toHaveBeenCalledWith(1, EVENT));
  });

  test('exibe mensagem de erro se a chamada falhar', async () => {
    toggleFavorite.mockRejectedValueOnce(new Error('network error'));
    mockFavorites();

    render(<FavoriteButton eventId={1} event={EVENT} />);
    fireEvent.click(screen.getByRole('button'));

    await waitFor(() =>
      expect(screen.getByRole('button')).toHaveAttribute(
        'title',
        'Não foi possível atualizar o favorito. Tente novamente.'
      )
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Não foi possível atualizar o favorito. Tente novamente.'
    );
  });

  test('fica desabilitado enquanto os favoritos carregam', () => {
    mockFavorites({ status: 'loading' });

    render(<FavoriteButton eventId={1} event={EVENT} />);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
