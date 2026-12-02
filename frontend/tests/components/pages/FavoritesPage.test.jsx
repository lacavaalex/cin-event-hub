import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { useFavorites } from '../../../src/hooks/useFavorites';
import FavoritesPage from '../../../src/pages/FavoritesPage';

vi.mock('../../../src/hooks/useFavorites');

const reload = vi.fn();

function mockFavorites(overrides = {}) {
  useFavorites.mockReturnValue({
    events: [],
    status: 'success',
    reload,
    ...overrides,
  });
}

function renderPage() {
  return render(
    <MemoryRouter>
      <FavoritesPage />
    </MemoryRouter>
  );
}

describe('FavoritesPage (US 6.2)', () => {
  beforeEach(() => {
    reload.mockReset();
  });

  afterEach(() => cleanup());

  test('mostra a mensagem de lista vazia apenas quando a carga deu certo', () => {
    mockFavorites();

    renderPage();

    expect(screen.getByText('Você ainda não tem eventos favoritos')).toBeInTheDocument();
  });

  test('mostra erro com opção de tentar novamente, sem mensagem de lista vazia', () => {
    mockFavorites({ status: 'error' });

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível sincronizar os favoritos. Tente novamente.'
    );
    expect(
      screen.queryByText('Você ainda não tem eventos favoritos')
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(reload).toHaveBeenCalledOnce();
  });

  test('não mostra vazio enquanto os favoritos carregam', () => {
    mockFavorites({ status: 'loading' });

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Carregando favoritos...');
    expect(
      screen.queryByText('Você ainda não tem eventos favoritos')
    ).not.toBeInTheDocument();
  });
});
