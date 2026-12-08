import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck, Stethoscope } from 'lucide-react';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';

const WORKFLOW_STAGES = [
  {
    key: 'booked',
    title: 'Booked',
    description: 'Patient has reserved a 30-minute clinic or video slot.',
  },
  {
    key: 'checked-in',
    title: 'Checked-in',
    description: 'Patient arrival is confirmed at the clinic reception or video lobby.',
  },
  {
    key: 'in-consultation',
    title: 'In-Consultation',
    description: 'Doctor is actively conducting the consultation.',
  },
  {
    key: 'completed',
    title: 'Completed',
    description: 'Consultation finished and visit record finalized.',
  },
];

export default function DoctorPanel() {
  const { user, role } = useAuth();

  return (
    <>
      <NavBar />
      <main className="container py-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1" style={{ color: '#0F172A' }}>
              Doctor Workspace
            </h1>
            <p className="ms-text-secondary mb-0">
              Welcome, {user?.name || 'Doctor'}. Manage consultation workflow and availability.
            </p>
          </div>

          <span
            className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill fw-semibold small"
            style={{ backgroundColor: '#CCFBF1', color: '#115E59' }}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Role: {role}</span>
          </span>
        </div>

        <section className="ms-card p-3 p-sm-4 mb-4" aria-label="Appointment status workflow">
          <div className="d-flex align-items-center gap-2 mb-3">
            <Stethoscope size={20} className="ms-text-primary" aria-hidden="true" />
            <h2 className="h5 fw-bold mb-0">Consultation Workflow</h2>
          </div>

          <div className="row g-3 align-items-stretch">
            {WORKFLOW_STAGES.map((stage, idx) => (
              <div key={stage.key} className="col-sm-6 col-lg-3 d-flex align-items-center gap-2">
                <div className="ms-workflow-step flex-grow-1 h-100 flex-column align-items-start">
                  <div className="d-flex align-items-center justify-content-between w-100">
                    <span className="fw-bold small" style={{ color: '#0F766E' }}>
                      Step {idx + 1}: {stage.title}
                    </span>
                    <CheckCircle2 size={16} className="ms-text-primary" aria-hidden="true" />
                  </div>
                  <p className="ms-text-secondary small mb-0">{stage.description}</p>
                </div>
                {idx < WORKFLOW_STAGES.length - 1 && (
                  <ArrowRight
                    size={16}
                    className="d-none d-lg-block ms-text-secondary flex-shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="ms-card p-3 p-sm-4" aria-label="Status management placeholder">
          <div className="d-flex align-items-center gap-2 mb-2">
            <ClipboardList size={20} className="ms-text-primary" aria-hidden="true" />
            <h2 className="h5 fw-bold mb-0">Status Management</h2>
          </div>
          <p className="ms-text-secondary small mb-0">
            Doctor status transitions (<code>booked</code> → <code>checked-in</code> →{' '}
            <code>in-consultation</code> → <code>completed</code>) and availability updates are
            supported via the clinic API endpoints (<code>PATCH /appointments/:id/status</code> and{' '}
            <code>PATCH /doctors/:id</code>).
          </p>
        </section>
      </main>
    </>
  );
}
