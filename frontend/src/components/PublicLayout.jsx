import { Outlet } from 'react-router-dom';
import { FavoritesProvider } from '../contexts/FavoritesContext';
import SiteHeader from './SiteHeader';

export default function PublicLayout() {
  return (
    <FavoritesProvider>
      <div className="site-shell">
        <SiteHeader />
        <div className="site-content">
          <Outlet />
        </div>
      </div>
    </FavoritesProvider>
  );
}
