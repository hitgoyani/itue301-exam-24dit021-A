const { randomInt } = require('node:crypto');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = new Map([
  ['booked', 'checked-in'],
  ['checked-in', 'in-consultation'],
  ['in-consultation', 'completed'],
]);

async function createAppointment(req, res) {
  const { doctorId, date, timeSlot, visitType } = req.appointmentInput;
  const doctor = await Doctor.findById(doctorId);
  if (!doctor?.isAvailable) {
    return res.status(400).json({ success: false, message: 'Doctor is unavailable or does not exist' });
  }

  const existing = await Appointment.exists({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (existing) return res.status(409).json({ success: false, message: 'Time slot already booked' });

  const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;
  let appointment;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const appointmentNo = `MS${Date.now()}${randomInt(100000, 1000000)}`;
    try {
      appointment = await Appointment.create({
        appointmentNo, doctorId, patientId: req.user.id, date, timeSlot, visitType, fee,
      });
      break;
    } catch (error) {
      const keys = error.keyPattern ?? {};
      if (error.code !== 11000 || keys.appointmentNo !== 1 || Object.keys(keys).length !== 1 ||
        attempt === 3) throw error;
    }
  }

  res.status(201).json({ success: true, message: 'Appointment booked', data: appointment });
  setImmediate(() => {
    try {
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo, doctorName: doctor.name, date, timeSlot,
      });
    } catch (error) {
      appointmentEvents.emit('error', error);
    }
  });
}

async function listMyAppointments(req, res) {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1 }).populate('doctorId', 'name specialization').lean();
  return res.json({ success: true, message: 'Appointments retrieved', data: appointments });
}

async function cancelAppointment(req, res) {
  const { id } = req.params;
  const appointment = await Appointment.findById(id).select('patientId status');
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
  if (!appointment.patientId.equals(req.user.id)) {
    return res.status(403).json({ success: false, message: 'Only the appointment owner can cancel it' });
  }
  if (appointment.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: id, status: 'booked', patientId: req.user.id },
    { status: 'cancelled' },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) return res.status(400).json({ success: false, message: 'Appointment status has changed' });
  return res.json({ success: true, message: 'Appointment cancelled', data: updated });
}

async function updateStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body ?? {};
  const appointment = await Appointment.findById(id).select('status');
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

  const nextStatus = NEXT_STATUS.get(appointment.status);
  if (!nextStatus || status !== nextStatus) {
    return res.status(400).json({ success: false, message: 'Invalid appointment status transition' });
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: id, status: appointment.status },
    { status },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) return res.status(400).json({ success: false, message: 'Appointment status has changed' });
  return res.json({ success: true, message: 'Appointment status updated', data: updated });
}

module.exports = { createAppointment, listMyAppointments, cancelAppointment, updateStatus };
