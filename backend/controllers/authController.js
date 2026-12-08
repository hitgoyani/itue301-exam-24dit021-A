const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function safeUser(user) {
  const { _id, name, email, phone, role } = user;
  return { _id, name, email, phone, role };
}

function validPassword(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 72;
}

async function register(req, res) {
  const { name, email, password, phone } = req.body ?? {};
  if ([name, email, phone].some((field) => typeof field !== 'string' || !field.trim()) ||
      !validPassword(password)) {
    return res.status(400).json({
      success: false, message: 'Provide name, email, phone and a password of 1–72 bytes',
    });
  }
  const user = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12) });
  return res.status(201).json({ success: true, message: 'Registered successfully', data: safeUser(user) });
}

async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim() || !validPassword(password)) {
    return res.status(400).json({ success: false, message: 'Provide an email and valid password' });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    algorithm: 'HS256', expiresIn: '1h',
  });
  return res.json({ success: true, message: 'Logged in successfully', data: { user: safeUser(user), token } });
}

module.exports = { register, login };
