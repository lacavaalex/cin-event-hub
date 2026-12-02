import { useState } from 'react';
import { useFavorites } from '../../hooks/useFavorites';

export default function FavoriteButton({
  eventId,
  event,
  showLabel = false,
  onChange,
}) {
  const { isFavorited, toggleFavorite, status } = useFavorites();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const favorited = isFavorited(eventId);
  const isLoading = status === 'loading';

  async function handleClick() {
    if (isSaving || isLoading) return;

    setIsSaving(true);
    setError('');

    try {
      const next = await toggleFavorite(eventId, event);
      onChange?.(next);
    } catch {
      setError('Não foi possível atualizar o favorito. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isSaving || isLoading}
        aria-pressed={favorited}
        aria-label={favorited ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        title={error || undefined}
        className={`favorite-button${showLabel ? ' favorite-button--details' : ''}${
          favorited ? ' is-favorited' : ''
        }`}
      >
        <span aria-hidden="true">{favorited ? '★' : '☆'}</span>
        {showLabel && (
          <span>{favorited ? 'Salvo nos favoritos' : 'Favoritar evento'}</span>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {error}
      </span>
    </>
  );
}
