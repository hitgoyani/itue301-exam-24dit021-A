import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Stethoscope,
  Video,
  XCircle,
} from 'lucide-react';

const STATUS_STYLE_MAP = {
  booked: { backgroundColor: '#DBEAFE', color: '#1E40AF' },
  'checked-in': { backgroundColor: '#CCFBF1', color: '#115E59' },
  'in-consultation': { backgroundColor: '#FFEDD5', color: '#C2410C' },
  completed: { backgroundColor: '#DCFCE7', color: '#166534' },
  cancelled: { backgroundColor: '#F1F5F9', color: '#475569' },
};

const STATUS_ICON_MAP = {
  booked: Clock,
  'checked-in': CheckCircle2,
  'in-consultation': Stethoscope,
  completed: CheckCircle2,
  cancelled: XCircle,
};

function formatUtcDate(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  isCancelling = false,
}) {
  const statusStyle = STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP.cancelled;
  const StatusIcon = STATUS_ICON_MAP[status] || Clock;
  const isVideo = visitType === 'video';

  return (
    <article className="ms-card p-3 p-sm-4 h-100 d-flex flex-column justify-content-between gap-3">
      <div>
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
          <div className="min-w-0">
            <span className="ms-text-secondary small fw-medium d-block ms-appt-no">
              Appointment #{appointmentNo}
            </span>
            <h2 className="h5 fw-bold mb-0 mt-1" style={{ color: '#0F172A' }}>
              {doctorName}
            </h2>
          </div>

          <span className="ms-status-badge" style={statusStyle}>
            <StatusIcon size={13} aria-hidden="true" />
            <span>{status}</span>
          </span>
        </div>

        <div className="d-flex flex-column gap-2 small">
          <div className="d-flex align-items-center gap-2">
            <CalendarDays size={16} className="ms-text-primary flex-shrink-0" aria-hidden="true" />
            <span>{formatUtcDate(date)}</span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <Clock size={16} className="ms-text-primary flex-shrink-0" aria-hidden="true" />
            <span>{timeSlot}</span>
          </div>

          <div className="d-flex align-items-center gap-2">
            {isVideo ? (
              <>
                <Video size={16} className="ms-text-primary flex-shrink-0" aria-hidden="true" />
                <span className="ms-video-tag">VIDEO</span>
              </>
            ) : (
              <>
                <MapPin size={16} className="ms-text-secondary flex-shrink-0" aria-hidden="true" />
                <span className="text-capitalize">{visitType}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="pt-3 border-top d-flex align-items-center justify-content-between gap-2">
        <div>
          <span className="ms-text-secondary small d-block">Consultation Fee</span>
          <span className="fw-bold fs-6" style={{ color: '#0F172A' }}>
            ₹{fee}
          </span>
        </div>

        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm fw-semibold"
            style={{ minHeight: 38, minWidth: 88 }}
            disabled={isCancelling}
            aria-label={`Cancel appointment ${appointmentNo}`}
            onClick={() => onCancel(appointmentNo)}
          >
            {isCancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}
