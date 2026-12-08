import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Stethoscope,
  Video,
} from 'lucide-react';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getClinicTodayDate() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const minDate = getClinicTodayDate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(minDate);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedConfirmation, setBookedConfirmation] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const res = await apiRequest('/doctors', {
          token,
          signal: controller.signal,
        });
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setDoctors(list);
        const firstAvailable = list.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!active || err.name === 'AbortError') return;
        setDoctorsError(err.message || 'Unable to load doctors. Please try again.');
      } finally {
        if (active) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      active = false;
      controller.abort();
    };
  }, [token]);

  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;

  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const videoDiscount =
    selectedDoctor && visitType === 'video'
      ? selectedDoctor.consultationFee - payableFee
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');
    setBookedConfirmation(null);

    if (!selectedDoctor || !selectedDoctor.isAvailable) {
      setSubmitError('Select an available doctor before confirming.');
      return;
    }
    if (!date || date < minDate) {
      setSubmitError(`Select an appointment date on or after ${minDate}.`);
      return;
    }
    if (!timeSlot) {
      setSubmitError('Select a preferred time slot.');
      return;
    }

    const submittedDoctorName = selectedDoctor.name;
    const submittedDate = date;
    const submittedSlot = timeSlot;
    const submittedVisitType = visitType;

    setSubmitting(true);
    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId: selectedDoctor._id,
          date: submittedDate,
          timeSlot: submittedSlot,
          visitType: submittedVisitType,
        },
      });
      const created = res.data || {};
      if (!created.appointmentNo) {
        throw new Error('Server confirmed booking without an appointment number.');
      }
      setBookedConfirmation({
        appointmentNo: created.appointmentNo,
        doctorName: submittedDoctorName,
        date: submittedDate,
        timeSlot: created.timeSlot || submittedSlot,
        visitType: created.visitType || submittedVisitType,
        fee: typeof created.fee === 'number' ? created.fee : payableFee,
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to book appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <NavBar />
      <main className="container py-4">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-1" style={{ color: '#0F172A' }}>
            Book an Appointment
          </h1>
          <p className="ms-text-secondary mb-0">
            Choose an available specialist, clinic date, time slot, and visit mode.
          </p>
        </div>

        {loadingDoctors ? (
          <div className="ms-card p-4 text-center" role="status" aria-live="polite">
            <div className="spinner-border text-success mb-2" aria-hidden="true" />
            <p className="mb-0 ms-text-secondary">Loading clinic specialists…</p>
          </div>
        ) : doctorsError ? (
          <div className="alert alert-danger" role="alert">
            {doctorsError}
          </div>
        ) : (
          <div className="row g-4 align-items-start">
            {/* Left Column: Booking Form */}
            <div className="col-lg-7">
              <div className="ms-card p-3 p-sm-4">
                {bookedConfirmation && (
                  <div className="alert alert-success mb-4" role="status" aria-live="polite">
                    <div className="d-flex align-items-start gap-2">
                      <CheckCircle2 size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
                      <div>
                        <div className="fw-bold ms-appt-no">
                          Appointment Confirmed — #{bookedConfirmation.appointmentNo}
                        </div>
                        <p className="small mb-2">
                          Your {bookedConfirmation.visitType} consultation with{' '}
                          {bookedConfirmation.doctorName} is scheduled for{' '}
                          {bookedConfirmation.date} at {bookedConfirmation.timeSlot} (Fee: ₹
                          {bookedConfirmation.fee}).
                        </p>
                        <Link
                          to="/my-appointments"
                          className="btn btn-sm btn-ms-primary text-decoration-none d-inline-flex align-items-center"
                        >
                          View My Appointments
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {submitError && (
                  <div className="alert alert-danger mb-4" role="alert" aria-live="assertive">
                    {submitError}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  {/* Doctor Selection */}
                  <div className="mb-4">
                    <label htmlFor="doctor-select" className="form-label fw-semibold">
                      1. Choose Doctor
                    </label>
                    <select
                      id="doctor-select"
                      className="form-select"
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                      disabled={submitting}
                      required
                    >
                      <option value="" disabled>
                        Select a specialist
                      </option>
                      {doctors.map((doc) => (
                        <option
                          key={doc._id}
                          value={doc._id}
                          disabled={!doc.isAvailable}
                        >
                          {doc.name} — {doc.specialization} (₹{doc.consultationFee}){' '}
                          {doc.isAvailable ? '• Available' : '• Unavailable'}
                        </option>
                      ))}
                    </select>
                    <div className="form-text">
                      Unavailable doctors are disabled and cannot be booked.
                    </div>
                  </div>

                  {/* Date */}
                  <div className="mb-4">
                    <label htmlFor="appointment-date" className="form-label fw-semibold">
                      2. Select Clinic Date
                    </label>
                    <input
                      id="appointment-date"
                      type="date"
                      className="form-control"
                      min={minDate}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      disabled={submitting}
                      required
                    />
                    <div className="form-text">
                      Clinic calendar uses Asia/Kolkata (earliest selectable date: {minDate}).
                    </div>
                  </div>

                  {/* Time Slot */}
                  <fieldset className="mb-4" disabled={submitting}>
                    <legend className="form-label fw-semibold fs-6 mb-2">
                      3. Choose Time Slot
                    </legend>
                    <div className="ms-slot-grid">
                      {ALLOWED_SLOTS.map((slot) => {
                        const isSelected = timeSlot === slot;
                        return (
                          <label
                            key={slot}
                            className={`ms-slot-option ${isSelected ? 'selected' : ''}`}
                          >
                            <input
                              type="radio"
                              name="timeSlot"
                              value={slot}
                              checked={isSelected}
                              onChange={(e) => setTimeSlot(e.target.value)}
                              className="visually-hidden"
                            />
                            <Clock size={14} aria-hidden="true" />
                            <span>{slot}</span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="form-text d-flex align-items-center gap-1 mt-2">
                      <Info size={14} className="flex-shrink-0" aria-hidden="true" />
                      <span>Final slot availability is confirmed by the clinic server upon submission.</span>
                    </div>
                  </fieldset>

                  {/* Visit Type */}
                  <fieldset className="mb-4" disabled={submitting}>
                    <legend className="form-label fw-semibold fs-6 mb-2">
                      4. Visit Type
                    </legend>
                    <div className="row g-2">
                      <div className="col-sm-6">
                        <label
                          className={`ms-slot-option justify-content-start px-3 py-3 w-100 ${
                            visitType === 'in-person' ? 'selected' : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="visitType"
                            value="in-person"
                            checked={visitType === 'in-person'}
                            onChange={(e) => setVisitType(e.target.value)}
                            className="visually-hidden"
                          />
                          <MapPin size={18} aria-hidden="true" />
                          <span className="text-start">
                            <span className="fw-semibold small d-block">In-Person</span>
                            <span className="ms-text-secondary d-block" style={{ fontSize: '0.75rem' }}>
                              Standard clinic visit
                            </span>
                          </span>
                        </label>
                      </div>
                      <div className="col-sm-6">
                        <label
                          className={`ms-slot-option justify-content-start px-3 py-3 w-100 ${
                            visitType === 'video' ? 'selected' : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="visitType"
                            value="video"
                            checked={visitType === 'video'}
                            onChange={(e) => setVisitType(e.target.value)}
                            className="visually-hidden"
                          />
                          <Video size={18} aria-hidden="true" />
                          <span className="text-start">
                            <span className="fw-semibold small d-block">Video Consultation</span>
                            <span className="d-block" style={{ fontSize: '0.75rem', color: '#115E59' }}>
                              20% fee discount
                            </span>
                          </span>
                        </label>
                      </div>
                    </div>
                  </fieldset>

                  <button
                    type="submit"
                    className="btn btn-ms-primary w-100"
                    disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
                  >
                    {submitting ? 'Confirming Appointment…' : 'Confirm Appointment'}
                  </button>
                </form>
              </div>
            </div>

            {/* Right Column: Live Consultation Summary */}
            <div className="col-lg-5">
              <aside className="ms-card-elevated p-3 p-sm-4" aria-label="Consultation summary">
                <h2 className="h5 fw-bold mb-3" style={{ color: '#0F172A' }}>
                  Consultation Summary
                </h2>

                {selectedDoctor ? (
                  <>
                    <div className="p-3 rounded-3 bg-light border mb-3">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <Stethoscope size={18} className="ms-text-primary" aria-hidden="true" />
                        <span className="fw-bold">{selectedDoctor.name}</span>
                      </div>
                      <div className="small ms-text-secondary">
                        {selectedDoctor.specialization}
                      </div>
                    </div>

                    <dl className="row small mb-3">
                      <dt className="col-5 ms-text-secondary fw-normal">Date</dt>
                      <dd className="col-7 text-end fw-medium mb-2 d-flex align-items-center justify-content-end gap-1">
                        <CalendarDays size={14} aria-hidden="true" />
                        <span>{date || '—'}</span>
                      </dd>

                      <dt className="col-5 ms-text-secondary fw-normal">Time Slot</dt>
                      <dd className="col-7 text-end fw-medium mb-2">{timeSlot || '—'}</dd>

                      <dt className="col-5 ms-text-secondary fw-normal">Visit Type</dt>
                      <dd className="col-7 text-end fw-medium text-capitalize mb-0">
                        {visitType}
                      </dd>
                    </dl>

                    <div className="border-top pt-3 d-flex flex-column gap-2 small">
                      <div className="d-flex justify-content-between">
                        <span className="ms-text-secondary">Original consultation fee</span>
                        <span>₹{selectedDoctor.consultationFee}</span>
                      </div>

                      {visitType === 'video' && (
                        <div className="d-flex justify-content-between fw-medium" style={{ color: '#115E59' }}>
                          <span>Video consultation discount (20%)</span>
                          <span>-₹{videoDiscount}</span>
                        </div>
                      )}

                      <div className="d-flex justify-content-between align-items-center border-top pt-2 mt-1">
                        <span className="fw-bold fs-6" style={{ color: '#0F172A' }}>
                          Payable fee: ₹{payableFee}
                        </span>
                      </div>
                      <p className="ms-text-secondary mb-0" style={{ fontSize: '0.76rem' }}>
                        No online payment is collected here; the clinic records the final fee on confirmation.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="ms-text-secondary small mb-0">
                    Select an available doctor to see consultation details and fee calculation.
                  </p>
                )}
              </aside>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
