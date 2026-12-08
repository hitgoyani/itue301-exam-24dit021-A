import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import {
  CalendarDays,
  Eye,
  EyeOff,
  HeartPulse,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function LoginPage() {
  const { user, token, role, login, logout } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (token && user) {
    if (role === 'doctor') {
      return <Navigate to="/doctor" replace />;
    }
    if (role === 'patient') {
      return <Navigate to="/book" replace />;
    }
    return (
      <main className="container py-5">
        <div className="ms-card-elevated mx-auto p-4 p-sm-5 text-center" style={{ maxWidth: 480 }}>
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
            style={{ width: 48, height: 48, backgroundColor: '#FEF3C7', color: '#92400E' }}
          >
            <ShieldAlert size={24} aria-hidden="true" />
          </div>
          <h1 className="h4 fw-bold mb-2">Unsupported Account Role</h1>
          <p className="ms-text-secondary small mb-4">
            Signed in as <strong>{user.name || user.email}</strong> ({role || 'unknown'}). This
            portal supports patient and doctor accounts only.
          </p>
          <button
            type="button"
            onClick={logout}
            className="btn btn-ms-primary d-inline-flex align-items-center gap-2"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </main>
    );
  }

  const switchMode = (nextMode) => {
    if (loading) return;
    setMode(nextMode);
    setError('');
    setSuccessMessage('');
    setPassword('');
    setShowPassword(false);
  };

  const validateForm = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Enter a valid email address (for example, name@example.com).';
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        return 'Enter your full name (at least 2 characters).';
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        return 'Enter a 10-digit mobile number using digits only.';
      }
      if (password.length < 6) {
        return 'Choose a password with at least 6 characters.';
      }
    } else if (!password) {
      return 'Enter your password to sign in.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccessMessage('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
          },
        });
        setMode('login');
        setPassword('');
        setShowPassword(false);
        setSuccessMessage('Patient account created. Sign in with your email and password.');
      } else {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: {
            email: email.trim(),
            password,
          },
        });
        const loggedInUser = res.data?.user;
        const authToken = res.data?.token;
        if (!loggedInUser || typeof authToken !== 'string') {
          throw new Error('Server returned an incomplete login response.');
        }
        login(loggedInUser, authToken);
        if (loggedInUser.role === 'doctor') {
          navigate('/doctor', { replace: true });
        } else if (loggedInUser.role === 'patient') {
          navigate('/book', { replace: true });
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ms-login-wrapper">
      <div className="container-fluid px-0 flex-grow-1">
        <div className="row g-0 min-vh-100">
          {/* Left Branding Panel (below form on mobile) */}
          <section className="col-lg-6 order-2 order-lg-1 ms-login-brand-panel d-flex flex-column justify-content-between">
            <div>
              <div className="d-inline-flex align-items-center gap-2 mb-4">
                <span
                  className="d-inline-flex align-items-center justify-content-center rounded-3"
                  style={{
                    width: 42,
                    height: 42,
                    backgroundColor: 'rgba(255,255,255,0.16)',
                  }}
                >
                  <HeartPulse size={24} color="#FFFFFF" aria-hidden="true" />
                </span>
                <div>
                  <span className="h4 fw-bold mb-0 text-white d-block">MediSlot</span>
                  <p className="mb-0 small" style={{ color: '#CCFBF1' }}>
                    Your health, your schedule.
                  </p>
                </div>
              </div>

              <h1 className="display-6 fw-bold text-white mb-3">
                Clinic appointments without waiting-room uncertainty.
              </h1>
              <p className="mb-4" style={{ color: '#F1F5F9', maxWidth: '34rem' }}>
                Browse clinic specialists, choose in-person or discounted video consultations,
                and track your visit status from one clean portal.
              </p>

              <div className="d-flex flex-column gap-3" style={{ maxWidth: '34rem' }}>
                <div className="ms-benefit-item">
                  <CalendarDays size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="fw-semibold">Structured 30-Minute Slots</div>
                    <div className="small" style={{ color: '#CCFBF1' }}>
                      Reserve morning clinic slots with server-enforced double-booking protection.
                    </div>
                  </div>
                </div>

                <div className="ms-benefit-item">
                  <Video size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="fw-semibold">20% Savings on Video Visits</div>
                    <div className="small" style={{ color: '#CCFBF1' }}>
                      Transparent consultation fee summary before you confirm your booking.
                    </div>
                  </div>
                </div>

                <div className="ms-benefit-item">
                  <ShieldCheck size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="fw-semibold">Live Visit Status Tracking</div>
                    <div className="small" style={{ color: '#CCFBF1' }}>
                      Follow every stage from booked and checked-in to completed.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 d-none d-lg-flex align-items-center justify-content-between border-top border-white border-opacity-25">
              <div className="d-flex align-items-center gap-2 small" style={{ color: '#CCFBF1' }}>
                <Stethoscope size={18} aria-hidden="true" />
                <span>Clinic Scheduling Portal</span>
              </div>
              <svg
                width="120"
                height="40"
                viewBox="0 0 120 40"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 22H26L34 8L44 33L54 14L62 22H116"
                  stroke="#99F6E4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </section>

          {/* Right Sign-In / Registration Card (prioritized first on mobile) */}
          <section className="col-lg-6 order-1 order-lg-2 d-flex align-items-center justify-content-center p-3 p-sm-4 p-lg-5">
            <div className="ms-card-elevated w-100 p-4 p-sm-5" style={{ maxWidth: 460 }}>
              <div className="mb-4">
                <h2 className="h4 fw-bold mb-1" style={{ color: '#0F172A' }}>
                  {mode === 'login' ? 'Sign in to MediSlot' : 'Create patient account'}
                </h2>
                <p className="ms-text-secondary small mb-0">
                  {mode === 'login'
                    ? 'Enter your clinic credentials to access your schedule.'
                    : 'Register as a patient to book and manage clinic appointments.'}
                </p>
              </div>

              {error && (
                <div className="alert alert-danger py-2 small" role="alert" aria-live="assertive">
                  {error}
                </div>
              )}

              {successMessage && (
                <div className="alert alert-success py-2 small" role="status" aria-live="polite">
                  {successMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                {mode === 'register' && (
                  <div className="mb-3">
                    <label htmlFor="auth-name" className="form-label fw-medium small">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Aarav Patel"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      disabled={loading}
                      required
                    />
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="auth-email" className="form-label fw-medium small">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    className="form-control"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    disabled={loading}
                    required
                  />
                </div>

                {mode === 'register' && (
                  <div className="mb-3">
                    <label htmlFor="auth-phone" className="form-label fw-medium small">
                      10-Digit Phone Number
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      inputMode="numeric"
                      className="form-control"
                      placeholder="9876543210"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      autoComplete="tel"
                      disabled={loading}
                      required
                    />
                  </div>
                )}

                <div className="mb-4">
                  <label htmlFor="auth-password" className="form-label fw-medium small">
                    Password
                  </label>
                  <div className="input-group">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-control"
                      placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-ms-outline d-inline-flex align-items-center justify-content-center"
                      style={{ minWidth: 44 }}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      disabled={loading}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-ms-primary w-100"
                  disabled={loading}
                >
                  {loading
                    ? mode === 'login'
                      ? 'Signing in…'
                      : 'Creating account…'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Register Patient Account'}
                </button>
              </form>

              <div className="text-center mt-4 pt-3 border-top">
                {mode === 'login' ? (
                  <p className="small ms-text-secondary mb-0">
                    New to MediSlot?{' '}
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
                      style={{ color: '#0F766E' }}
                      onClick={() => switchMode('register')}
                      disabled={loading}
                    >
                      Create a patient account
                    </button>
                  </p>
                ) : (
                  <p className="small ms-text-secondary mb-0">
                    Already registered?{' '}
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
                      style={{ color: '#0F766E' }}
                      onClick={() => switchMode('login')}
                      disabled={loading}
                    >
                      Back to sign in
                    </button>
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
