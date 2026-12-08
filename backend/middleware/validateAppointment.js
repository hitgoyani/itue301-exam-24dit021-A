const { TIME_SLOTS, VISIT_TYPES } = require('../utils/constants');

const kolkataCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body ?? {};
  const errors = [];

  if (typeof doctorId !== 'string' || !/^[a-f0-9]{24}$/i.test(doctorId)) {
    errors.push('doctorId must be a 24-character hexadecimal ObjectId');
  }

  const normalized = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T00:00:00.000Z`)
    : null;
  if (!normalized || Number.isNaN(normalized.getTime()) || normalized.toISOString().slice(0, 10) !== date) {
    errors.push('date must be a valid calendar date in YYYY-MM-DD format');
  } else if (date < kolkataCalendar.format(new Date())) {
    errors.push('date cannot be in the past in Asia/Kolkata');
  }

  if (!TIME_SLOTS.includes(timeSlot)) errors.push('Select a permitted time slot');
  if (!VISIT_TYPES.includes(visitType)) errors.push('visitType must be in-person or video');

  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Invalid appointment details', errors });
  }
  req.appointmentInput = { doctorId, date: normalized, timeSlot, visitType };
  next();
};
