module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((field) =>
      field.name === 'CastError' ? `Invalid ${field.path}` : field.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier or value' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON' });
  }
  if ([400, 413, 415].includes(error.status) && error.type) {
    return res.status(error.status).json({ success: false, message: 'Invalid request body' });
  }
  if (error.code === 11000 && error.keyPattern?.email === 1) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }
  if (error.code === 11000 && error.keyPattern?.doctorId === 1 &&
      error.keyPattern?.date === 1 && error.keyPattern?.timeSlot === 1) {
    return res.status(409).json({ success: false, message: 'Time slot already booked' });
  }
  console.error('[API] Unexpected request failure');
  return res.status(500).json({ success: false, message: 'Internal server error' });
};
