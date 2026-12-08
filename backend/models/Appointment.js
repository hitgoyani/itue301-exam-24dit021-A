const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, OCCUPIED_STATUSES } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, required: true, enum: TIME_SLOTS },
  visitType: { type: String, enum: VISIT_TYPES, default: 'in-person' },
  fee: { type: Number, required: true, min: 0 },
  status: { type: String, enum: [...OCCUPIED_STATUSES, 'cancelled'], default: 'booked' },
}, { collection: 'Appointment', timestamps: true });

appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
