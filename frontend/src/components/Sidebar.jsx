import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useLogin } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useLogin();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span>IncidentHub</span>
      </div>
      <nav className="nav-links">
        <Link to="/" className={isActive('/') && location.pathname === '/' ? 'active' : ''}>
          Dashboard
        </Link>
        <Link to="/incidents" className={isActive('/incidents') ? 'active' : ''}>
          Incidents
        </Link>
        <Link to="/incidents/new" className={location.pathname === '/incidents/new' ? 'active' : ''}>
          Create Incident
        </Link>
      </nav>
      <div className="user-info">
        <p>{user?.name || 'Guest'}</p>
        <p className="role">{user?.role || ''}</p>
        <button onClick={handleLogout} className="btn-secondary" style={{ width: '100%', marginTop: '0.5rem' }}>
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
