import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CalendarDays, Filter } from 'lucide-react';
import AppointmentCard from '../components/AppointmentCard';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest('/appointments/my', { token });
        if (!active) return;
        setAppointments(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setCancelError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await apiRequest(`/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        token,
      });
      const updated = res.data;

      setAppointments((prev) =>
        prev.map((item) => {
          if (item._id !== target._id) return item;
          const preservedDoctor =
            updated.doctorId && typeof updated.doctorId === 'object'
              ? updated.doctorId
              : item.doctorId;
          return {
            ...item,
            ...updated,
            doctorId: preservedDoctor,
          };
        })
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setCancelError(err.message || 'Unable to cancel appointment. Please try again.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  const totalCount = appointments.length;
  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;

  return (
    <>
      <NavBar />
      <main className="container py-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1" style={{ color: '#0F172A' }}>
              My Appointments
            </h1>
            <p className="ms-text-secondary mb-0">
              Track upcoming consultations, filter by status or visit type, and manage bookings.
            </p>
          </div>

          <Link to="/book" className="btn btn-ms-primary text-decoration-none d-inline-flex align-items-center gap-2">
            <CalendarDays size={17} aria-hidden="true" />
            <span>Book New Slot</span>
          </Link>
        </div>

        {/* Summary Counters */}
        {!loading && !error && (
          <div className="row g-3 mb-4">
            <div className="col-4">
              <div className="ms-card p-3">
                <div className="ms-text-secondary small">Total</div>
                <div className="h4 fw-bold mb-0">{totalCount}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="ms-card p-3">
                <div className="ms-text-secondary small">Active Booked</div>
                <div className="h4 fw-bold mb-0" style={{ color: '#1E40AF' }}>
                  {bookedCount}
                </div>
              </div>
            </div>
            <div className="col-4">
              <div className="ms-card p-3">
                <div className="ms-text-secondary small">Video Visits</div>
                <div className="h4 fw-bold mb-0" style={{ color: '#0F766E' }}>
                  {videoCount}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <section className="ms-card p-3 mb-4" aria-label="Filter appointments">
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <label htmlFor="filter-status" className="form-label small fw-semibold d-flex align-items-center gap-1">
                <Filter size={14} aria-hidden="true" />
                <span>Status</span>
              </label>
              <select
                id="filter-status"
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-5">
              <label htmlFor="filter-visit-type" className="form-label small fw-semibold">
                Visit Type
              </label>
              <select
                id="filter-visit-type"
                className="form-select"
                value={visitTypeFilter}
                onChange={(e) => setVisitTypeFilter(e.target.value)}
              >
                {VISIT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-2">
              <button
                type="button"
                className="btn btn-ms-outline w-100"
                onClick={() => {
                  setStatusFilter('All');
                  setVisitTypeFilter('All');
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </section>

        {cancelError && (
          <div className="alert alert-danger mb-4" role="alert">
            {cancelError}
          </div>
        )}

        {loading ? (
          <div className="ms-card p-5 text-center">
            <div className="spinner-border text-success mb-2" role="status" aria-hidden="true" />
            <p className="mb-0 ms-text-secondary">Loading your appointments…</p>
          </div>
        ) : error ? (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="ms-card p-5 text-center">
            <h2 className="h5 fw-bold mb-2">No appointments found</h2>
            <p className="ms-text-secondary small mb-3">
              {appointments.length === 0
                ? 'You have not booked any appointments yet.'
                : 'No appointments match the selected filters.'}
            </p>
            {appointments.length === 0 && (
              <Link to="/book" className="btn btn-ms-primary text-decoration-none">
                Book Your First Appointment
              </Link>
            )}
          </div>
        ) : (
          <div className="row g-3">
            {filteredAppointments.map((appt) => (
              <div key={appt._id || appt.appointmentNo} className="col-md-6 col-lg-4">
                <AppointmentCard
                  appointmentNo={appt.appointmentNo}
                  doctorName={appt.doctorId?.name || 'Assigned Doctor'}
                  date={appt.date}
                  timeSlot={appt.timeSlot}
                  visitType={appt.visitType}
                  status={appt.status}
                  fee={appt.fee}
                  onCancel={handleCancel}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
