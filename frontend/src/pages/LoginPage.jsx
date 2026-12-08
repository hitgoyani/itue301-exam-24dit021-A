import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import {
  CalendarDays,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function LoginPage() {
  const { user, token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (token && user) {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMessage('');
    setPassword('');
  };

  const validateForm = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        return 'Please enter your full name (at least 2 characters).';
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        return 'Phone number must be a valid 10-digit number.';
      }
      if (password.length < 6) {
        return 'Password must be at least 6 characters long.';
      }
    } else if (!password) {
      return 'Please enter your password.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
        setSuccessMessage('Account created successfully. Please sign in to continue.');
      } else {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: {
            email: email.trim(),
            password,
          },
        });
        const { user: loggedInUser, token: authToken } = res.data;
        login(loggedInUser, authToken);
        navigate(loggedInUser.role === 'doctor' ? '/doctor' : '/book', {
          replace: true,
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ms-login-wrapper">
      <div className="container-fluid px-0 flex-grow-1">
        <div className="row g-0 min-vh-100">
          {/* Left Branding Panel */}
          <section className="col-lg-6 ms-login-brand-panel d-flex flex-column justify-content-between">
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
                  <h1 className="h4 fw-bold mb-0 text-white">MediSlot</h1>
                  <p className="mb-0 small" style={{ color: '#CCFBF1' }}>
                    Your health, your schedule.
                  </p>
                </div>
              </div>

              <h2 className="display-6 fw-bold text-white mb-3">
                Clinic appointments without waiting-room uncertainty.
              </h2>
              <p className="mb-4" style={{ color: '#E2E8F0', maxWidth: '34rem' }}>
                Book verified specialists, choose in-person or discounted video
                consultations, and track your visit status from one clean portal.
              </p>

              <div className="d-flex flex-column gap-3" style={{ maxWidth: '34rem' }}>
                <div className="ms-benefit-item">
                  <CalendarDays size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="fw-semibold">Structured 30-Minute Slots</div>
                    <div className="small" style={{ color: '#CCFBF1' }}>
                      Reserve morning clinic slots with real-time double-booking protection.
                    </div>
                  </div>
                </div>

                <div className="ms-benefit-item">
                  <Video size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="fw-semibold">20% Savings on Video Visits</div>
                    <div className="small" style={{ color: '#CCFBF1' }}>
                      Transparent fee calculation before you confirm your consultation.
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

            {/* Lightweight Local SVG Medical Illustration */}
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

          {/* Right Sign-In / Registration Card */}
          <section className="col-lg-6 d-flex align-items-center justify-content-center p-3 p-sm-4 p-lg-5">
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
                <div className="alert alert-danger py-2 small" role="alert">
                  {error}
                </div>
              )}

              {successMessage && (
                <div className="alert alert-success py-2 small" role="status">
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
                      className="form-control"
                      placeholder="9876543210"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      autoComplete="tel"
                      required
                    />
                  </div>
                )}

                <div className="mb-4">
                  <label htmlFor="auth-password" className="form-label fw-medium small">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    className="form-control"
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                  />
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
