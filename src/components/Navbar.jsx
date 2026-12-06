import { NavLink, useNavigate } from 'react-router-dom';
import { Flame, MapPin, Bookmark, History, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <div className="brand" onClick={() => navigate('/')} role="button" tabIndex={0}>
          <span className="brand-icon">
            <Flame size={18} />
          </span>
          <div>
            <span className="brand-title">Wildfire Risk Portal</span>
            <span className="brand-subtitle">India FWI Prediction</span>
          </div>
        </div>

        <nav className="nav-links" aria-label="Primary">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <MapPin size={16} />
            <span>Prediction Map</span>
          </NavLink>
          <NavLink
            to="/saved-areas"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Bookmark size={16} />
            <span>Saved Areas</span>
          </NavLink>
          <NavLink
            to="/history"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <History size={16} />
            <span>Search History</span>
          </NavLink>
        </nav>
      </div>

      <div className="navbar-right">
        <div className="user-pill" title={user?.email || ''}>
          <User size={15} />
          <span>{user?.name || 'User'}</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}
