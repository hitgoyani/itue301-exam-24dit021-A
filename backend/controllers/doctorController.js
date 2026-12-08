const Doctor = require('../models/Doctor');
const cache = require('../config/cache');

const DOCTORS_KEY = 'doctors:all';
const DOCTOR_FIELDS = 'name specialization consultationFee isAvailable';
let cacheGeneration = 0;

async function listDoctors(req, res) {
  const cached = cache.get(DOCTORS_KEY);
  if (cached !== undefined) {
    return res.set('X-Cache', 'HIT').json({ success: true, message: 'Doctors retrieved', data: cached });
  }

  const generation = cacheGeneration;
  const doctors = await Doctor.find().select(DOCTOR_FIELDS).lean();
  if (generation === cacheGeneration) cache.set(DOCTORS_KEY, doctors);
  return res.set('X-Cache', 'MISS').json({ success: true, message: 'Doctors retrieved', data: doctors });
}

async function updateDoctor(req, res) {
  const body = req.body ?? {};
  if (Array.isArray(body) || (Object.keys(body).length && typeof body.isAvailable !== 'boolean')) {
    return res.status(400).json({ success: false, message: 'isAvailable must be a boolean' });
  }

  const updated = typeof body.isAvailable === 'boolean'
    ? await Doctor.findByIdAndUpdate(req.params.id, { isAvailable: body.isAvailable }, {
      returnDocument: 'after', runValidators: true,
    })
    // Toggle at the database so successive concurrent toggles both take effect.
    : await Doctor.findByIdAndUpdate(req.params.id, [
      { $set: { isAvailable: { $not: ['$isAvailable'] } } },
    ], { returnDocument: 'after', updatePipeline: true });

  if (!updated) return res.status(404).json({ success: false, message: 'Doctor not found' });
  cacheGeneration += 1;
  cache.del(DOCTORS_KEY);
  const { _id, name, specialization, consultationFee, isAvailable } = updated;
  return res.json({
    success: true, message: 'Availability updated',
    data: { _id, name, specialization, consultationFee, isAvailable },
  });
}

module.exports = { listDoctors, updateDoctor };
