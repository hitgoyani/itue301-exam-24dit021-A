import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import {
  CalendarDays,
  HeartPulse,
  LogOut,
  Menu,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/', { replace: true });
  };

  const homePath = role === 'doctor' ? '/doctor' : '/book';

  return (
    <header className="ms-navbar sticky-top">
      <nav className="container py-2" aria-label="Primary navigation">
        <div className="d-flex align-items-center justify-content-between gap-2">
          <Link
            to={homePath}
            className="d-inline-flex align-items-center gap-2 text-decoration-none"
            onClick={() => setMenuOpen(false)}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3"
              style={{
                width: 36,
                height: 36,
                backgroundColor: '#0F766E',
                color: '#FFFFFF',
              }}
            >
              <HeartPulse size={20} aria-hidden="true" />
            </span>
            <span>
              <span className="fw-bold d-block lh-1" style={{ color: '#0F172A', fontSize: '1.05rem' }}>
                MediSlot
              </span>
              <span className="ms-text-secondary d-none d-sm-block" style={{ fontSize: '0.72rem' }}>
                Your health, your schedule.
              </span>
            </span>
          </Link>

          <button
            type="button"
            className="btn btn-ms-outline d-md-none d-inline-flex align-items-center justify-content-center"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className="d-none d-md-flex align-items-center gap-2">
            {role === 'doctor' ? (
              <NavLink
                to="/doctor"
                className={({ isActive }) => `ms-nav-link ${isActive ? 'active' : ''}`}
              >
                <Stethoscope size={17} aria-hidden="true" />
                <span>Doctor Panel</span>
              </NavLink>
            ) : (
              <>
                <NavLink
                  to="/book"
                  className={({ isActive }) => `ms-nav-link ${isActive ? 'active' : ''}`}
                >
                  <CalendarDays size={17} aria-hidden="true" />
                  <span>Book Appointment</span>
                </NavLink>
                <NavLink
                  to="/my-appointments"
                  className={({ isActive }) => `ms-nav-link ${isActive ? 'active' : ''}`}
                >
                  <Stethoscope size={17} aria-hidden="true" />
                  <span>My Appointments</span>
                </NavLink>
              </>
            )}

            <div className="vr mx-1 text-secondary opacity-25" />

            <div className="d-inline-flex align-items-center gap-2 px-2 py-1 rounded-3 bg-light border">
              <UserRound size={16} className="ms-text-primary" aria-hidden="true" />
              <span className="fw-medium small" style={{ color: '#0F172A' }}>
                {user?.name || 'User'}
              </span>
              <span
                className="badge rounded-pill text-capitalize"
                style={{ backgroundColor: '#CCFBF1', color: '#115E59', fontSize: '0.7rem' }}
              >
                {role}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ms-outline d-inline-flex align-items-center gap-2 btn-sm"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="d-md-none pt-3 pb-2 border-top mt-2 d-flex flex-column gap-2">
            <div className="d-flex align-items-center gap-2 px-2 py-2 rounded-3 bg-light border">
              <UserRound size={16} className="ms-text-primary" aria-hidden="true" />
              <span className="fw-medium small">{user?.name || 'User'}</span>
              <span
                className="badge rounded-pill text-capitalize ms-auto"
                style={{ backgroundColor: '#CCFBF1', color: '#115E59', fontSize: '0.7rem' }}
              >
                {role}
              </span>
            </div>

            {role === 'doctor' ? (
              <NavLink
                to="/doctor"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => `ms-nav-link ${isActive ? 'active' : ''}`}
              >
                <Stethoscope size={17} aria-hidden="true" />
                <span>Doctor Panel</span>
              </NavLink>
            ) : (
              <>
                <NavLink
                  to="/book"
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `ms-nav-link ${isActive ? 'active' : ''}`}
                >
                  <CalendarDays size={17} aria-hidden="true" />
                  <span>Book Appointment</span>
                </NavLink>
                <NavLink
                  to="/my-appointments"
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `ms-nav-link ${isActive ? 'active' : ''}`}
                >
                  <Stethoscope size={17} aria-hidden="true" />
                  <span>My Appointments</span>
                </NavLink>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ms-outline d-inline-flex align-items-center justify-content-center gap-2 mt-1"
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
