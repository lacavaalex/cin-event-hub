import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FavoritesProvider } from '../../../src/contexts/FavoritesContext';
import { useFavorites } from '../../../src/hooks/useFavorites';
import {
  favoriteEvent,
  getFavorites,
  unfavoriteEvent,
} from '../../../src/services/eventsApi';

vi.mock('../../../src/services/eventsApi');

const EVENT = { id: 2, title: 'Evento favorito' };

function renderFavorites() {
  return renderHook(() => useFavorites(), { wrapper: FavoritesProvider });
}

describe('FavoritesProvider (US 6.1/6.2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => cleanup());

  test('carrega os favoritos da API na montagem', async () => {
    getFavorites.mockResolvedValueOnce([{ id: 1, title: 'Evento' }]);

    const { result } = renderFavorites();

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.events).toEqual([{ id: 1, title: 'Evento' }]);
    expect(result.current.isFavorited(1)).toBe(true);
    expect(result.current.isFavorited(2)).toBe(false);
  });

  test('favorita de forma otimista e persiste na API', async () => {
    getFavorites.mockResolvedValueOnce([]);
    favoriteEvent.mockResolvedValueOnce({ event_id: 2, is_favorited: true });

    const { result } = renderFavorites();
    await waitFor(() => expect(result.current.status).toBe('success'));

    let next;
    await act(async () => {
      next = await result.current.toggleFavorite(EVENT.id, EVENT);
    });

    expect(next).toBe(true);
    expect(favoriteEvent).toHaveBeenCalledWith(EVENT.id);
    expect(result.current.isFavorited(EVENT.id)).toBe(true);
    expect(result.current.events).toEqual([EVENT]);
  });

  test('remove de forma otimista e persiste na API', async () => {
    getFavorites.mockResolvedValueOnce([EVENT]);
    unfavoriteEvent.mockResolvedValueOnce({ event_id: 2, is_favorited: false });

    const { result } = renderFavorites();
    await waitFor(() => expect(result.current.status).toBe('success'));

    let next;
    await act(async () => {
      next = await result.current.toggleFavorite(EVENT.id, EVENT);
    });

    expect(next).toBe(false);
    expect(unfavoriteEvent).toHaveBeenCalledWith(EVENT.id);
    expect(result.current.isFavorited(EVENT.id)).toBe(false);
    expect(result.current.events).toEqual([]);
  });

  test('desfaz a alteração otimista quando a API falha', async () => {
    getFavorites.mockResolvedValueOnce([]);
    favoriteEvent.mockRejectedValueOnce(new Error('network error'));

    const { result } = renderFavorites();
    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => {
      await expect(
        result.current.toggleFavorite(EVENT.id, EVENT)
      ).rejects.toThrow('network error');
    });

    expect(result.current.status).toBe('error');
    expect(result.current.isFavorited(EVENT.id)).toBe(false);
    expect(result.current.events).toEqual([]);
  });

  test('recarrega os favoritos após erro', async () => {
    getFavorites
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce([EVENT]);

    const { result } = renderFavorites();
    await waitFor(() => expect(result.current.status).toBe('error'));

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.isFavorited(EVENT.id)).toBe(true);
  });
});
