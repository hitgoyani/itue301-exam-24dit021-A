const ROLES = ['patient', 'doctor', 'admin'];
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = ['in-person', 'video'];
const OCCUPIED_STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed'];
const SLOT_INDEX = { doctorId: 1, date: 1, timeSlot: 1 };
const SLOT_INDEX_NAME = 'doctor_slot';

module.exports = { ROLES, TIME_SLOTS, VISIT_TYPES, OCCUPIED_STATUSES, SLOT_INDEX, SLOT_INDEX_NAME };
