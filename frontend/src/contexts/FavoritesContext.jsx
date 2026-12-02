import { useCallback, useEffect, useMemo, useState } from 'react';
import { favoriteEvent, getFavorites, unfavoriteEvent } from '../services/eventsApi';
import { FavoritesContext } from './favoritesContextValue';

export function FavoritesProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', events: [], error: null });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setState((current) => ({ status: 'loading', events: current.events, error: null }));

    getFavorites(controller.signal)
      .then((events) => {
        setState({
          status: 'success',
          events: Array.isArray(events) ? events : [],
          error: null,
        });
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setState((current) => ({
          status: 'error',
          events: current.events,
          error,
        }));
      });

    return () => controller.abort();
  }, [reloadToken]);

  const favoriteIds = useMemo(
    () => new Set(state.events.map((event) => Number(event.id))),
    [state.events]
  );

  const isFavorited = useCallback(
    (eventId) => favoriteIds.has(Number(eventId)),
    [favoriteIds]
  );

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const toggleFavorite = useCallback(
    async (eventId, event) => {
      const numericId = Number(eventId);
      const wasFavorited = favoriteIds.has(numericId);
      const previousEvents = state.events;

      setState((current) => ({
        status: 'success',
        error: null,
        events: wasFavorited
          ? current.events.filter((item) => Number(item.id) !== numericId)
          : event
            ? [
                ...current.events.filter((item) => Number(item.id) !== numericId),
                event,
              ]
            : current.events,
      }));

      try {
        if (wasFavorited) {
          await unfavoriteEvent(numericId);
        } else {
          await favoriteEvent(numericId);
        }
        return !wasFavorited;
      } catch (error) {
        setState((current) => ({
          ...current,
          status: 'error',
          events: previousEvents,
          error,
        }));
        throw error;
      }
    },
    [favoriteIds, state.events]
  );

  return (
    <FavoritesContext.Provider
      value={{
        events: state.events,
        status: state.status,
        error: state.error,
        isFavorited,
        toggleFavorite,
        reload,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}
