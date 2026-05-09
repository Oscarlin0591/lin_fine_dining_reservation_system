import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <nav className="navbar navbar-expand-lg navbar-dark-custom navbar-dark sticky-top">
      <div className="container">
        <Link className="navbar-brand navbar-brand-custom d-flex align-items-center gap-2" to="/">
          <img src="/favicon.svg" alt="Lin Fine Dining" width="28" height="28" />
          Lin Fine Dining
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className={`collapse navbar-collapse ${expanded ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link
                className={`nav-link ${isActive('/search') ? 'text-white' : 'text-white-50'}`}
                to="/search"
                onClick={() => setExpanded(false)}
                style={{ letterSpacing: '0.06em', fontSize: '0.85rem' }}
              >
                Reservations
              </Link>
            </li>
            {user?.role === 'host' && (
              <>
                <li className="nav-item">
                  <Link
                    className={`nav-link ${isActive('/host') ? 'text-white' : 'text-white-50'}`}
                    to="/host"
                    onClick={() => setExpanded(false)}
                    style={{ letterSpacing: '0.06em', fontSize: '0.85rem' }}
                  >
                    Dashboard
                  </Link>
                </li>
                <li className="nav-item">
                  <Link
                    className={`nav-link ${isActive('/host/tables') ? 'text-white' : 'text-white-50'}`}
                    to="/host/tables"
                    onClick={() => setExpanded(false)}
                    style={{ letterSpacing: '0.06em', fontSize: '0.85rem' }}
                  >
                    Tables
                  </Link>
                </li>
                <li className="nav-item">
                  <Link
                    className={`nav-link ${isActive('/host/guests') ? 'text-white' : 'text-white-50'}`}
                    to="/host/guests"
                    onClick={() => setExpanded(false)}
                    style={{ letterSpacing: '0.06em', fontSize: '0.85rem' }}
                  >
                    Guests
                  </Link>
                </li>
              </>
            )}
          </ul>

          <ul className="navbar-nav ms-auto mb-2 mb-lg-0">
            {user ? (
              <>
                {user.role === 'guest' && (
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${isActive('/reservations') ? 'text-white' : 'text-white-50'}`}
                      to="/reservations"
                      onClick={() => setExpanded(false)}
                      style={{ letterSpacing: '0.06em', fontSize: '0.85rem' }}
                    >
                      My Reservations
                    </Link>
                  </li>
                )}
                <li className="nav-item dropdown">
                  <button
                    className="nav-link dropdown-toggle text-white-50 btn btn-link border-0 p-0 ms-3"
                    style={{ letterSpacing: '0.06em', fontSize: '0.85rem', textDecoration: 'none' }}
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    {user.name}
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end" style={{ backgroundColor: '#fff', minWidth: '160px' }}>
                    {user.role === 'guest' && (
                      <li>
                        <Link
                          className="dropdown-item"
                          to="/profile"
                          onClick={() => setExpanded(false)}
                          style={{ fontSize: '0.88rem' }}
                        >
                          Profile
                        </Link>
                      </li>
                    )}
                    <li>
                      <button
                        className="dropdown-item text-danger"
                        onClick={handleLogout}
                        style={{ fontSize: '0.88rem' }}
                      >
                        Sign Out
                      </button>
                    </li>
                  </ul>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <Link
                    className="nav-link text-white-50"
                    to="/login"
                    onClick={() => setExpanded(false)}
                    style={{ letterSpacing: '0.06em', fontSize: '0.85rem' }}
                  >
                    Sign In
                  </Link>
                </li>
                <li className="nav-item ms-2">
                  <Link
                    className="btn btn-gold btn-sm"
                    to="/register"
                    onClick={() => setExpanded(false)}
                  >
                    Reserve
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
