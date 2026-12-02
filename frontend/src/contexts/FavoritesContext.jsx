import { useCallback, useEffect, useMemo, useState } from 'react';
import { favoriteEvent, getFavorites, unfavoriteEvent } from '../services/eventsApi';
import { FavoritesContext } from './favoritesContextValue';

export function FavoritesProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', events: [], error: null });

  useEffect(() => {
    const controller = new AbortController();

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
        setState({ status: 'error', events: [], error });
      });

    return () => controller.abort();
  }, []);

  const favoriteIds = useMemo(
    () => new Set(state.events.map((event) => Number(event.id))),
    [state.events]
  );

  const isFavorited = useCallback(
    (eventId) => favoriteIds.has(Number(eventId)),
    [favoriteIds]
  );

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
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}
