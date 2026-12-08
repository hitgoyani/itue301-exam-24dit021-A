const jwt = require('jsonwebtoken');
const { isObjectIdOrHexString } = require('mongoose');
const { ROLES } = require('../utils/constants');

module.exports = function authGuard(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
  try {
    if (!match) throw new Error('Missing bearer token');
    const { id, role, exp } = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof id !== 'string' || !isObjectIdOrHexString(id) || !ROLES.includes(role) ||
        !Number.isFinite(exp)) {
      throw new Error('Invalid token claims');
    }
    req.user = { id, role };
  } catch {
    return res.status(401).json({ success: false, message: 'A valid Bearer token is required' });
  }
  next();
};
