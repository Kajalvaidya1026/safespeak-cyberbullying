import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { LogOut, ShieldAlert } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="navbar glass-nav">
      <div className="nav-brand">
        <ShieldAlert size={28} className="brand-icon" />
        <span className="brand-name">SafeSpeak</span>
      </div>
      
      <div className="nav-menu">
        {user ? (
          <>
            <div className="nav-links user-nav">
              <Link to="/dashboard" className="nav-link">Dashboard</Link>
              <Link to="/analyze" className="nav-link">Analyze</Link>
              <Link to="/history" className="nav-link">History</Link>
              {(user.role === 'ADMIN' || user.role === 'MODERATOR') && (
                <Link to="/reports" className="nav-link">Reports</Link>
              )}
              {user.role === 'ADMIN' && (
                <Link to="/admin" className="nav-link">Admin</Link>
              )}
            </div>
            <div className="user-actions">
              <span className="nav-greeting">Hello, {user.name}</span>
              <button onClick={logout} className="logout-btn">
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          </>
        ) : (
          <div className="nav-links">
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="nav-link primary-link">Sign Up</Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
