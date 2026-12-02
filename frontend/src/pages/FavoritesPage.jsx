import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import EventCard from '../components/EventCard';
import { useFavorites } from '../hooks/useFavorites';
import { getAnonymousUserId } from '../services/anonymousUser';
import { sortByDate } from '../services/eventService';
import '../styles/home.css';

export default function FavoritesPage() {
  const anonymousId = useMemo(() => getAnonymousUserId(), []);
  const { events, status, reload } = useFavorites();
  const favoriteEvents = useMemo(() => sortByDate(events), [events]);

  return (
    <main className="favorites-page" data-anonymous-user-id={anonymousId}>
      <h1>Meus Favoritos</h1>
      <p className="favorites-lead">
        Seus favoritos são associados a este navegador, sem login de aluno.
      </p>

      {status === 'loading' && <p role="status">Carregando favoritos...</p>}

      {status === 'error' && (
        <div role="alert" className="favorites-empty favorites-error">
          <p>Não foi possível sincronizar os favoritos. Tente novamente.</p>
          <button type="button" className="favorites-retry" onClick={reload}>
            Tentar novamente
          </button>
        </div>
      )}

      {status === 'success' && favoriteEvents.length === 0 && (
        <p className="favorites-empty">Você ainda não tem eventos favoritos</p>
      )}

      {favoriteEvents.length > 0 && (
        <section className="favorites-list" aria-label="Eventos favoritados">
          {favoriteEvents.map((event, index) => (
            <EventCard key={event.id} event={event} index={index} />
          ))}
        </section>
      )}

      <p className="favorites-id">
        Identificador anônimo: <code>{anonymousId.slice(0, 8)}…</code>
      </p>
      <Link to="/" className="favorites-back">Ver eventos</Link>
    </main>
  );
}
