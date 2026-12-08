module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    // Mongoose validator messages can interpolate rejected values.
    const errors = Object.values(error.errors).map((field) => {
      if (field.kind === 'regexp' && field.path === 'phone') return 'Phone must contain exactly 10 digits';
      if (field.kind === 'regexp' && field.path === 'email') return 'Enter a valid email address';
      return 'Invalid field value';
    });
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
  if (error.code === 11000) {
    const keys = error.keyPattern ?? {};
    const size = Object.keys(keys).length;
    if (size === 1 && keys.email === 1) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    if (size === 3 && keys.doctorId === 1 && keys.date === 1 && keys.timeSlot === 1) {
      return res.status(409).json({ success: false, message: 'Time slot already booked' });
    }
  }
  console.error('[API] Unexpected request failure');
  return res.status(500).json({ success: false, message: 'Internal server error' });
};
