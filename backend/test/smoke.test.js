const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { setTimeout } = require('node:timers/promises');
const { test } = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const cache = require('../config/cache');
const appointmentEvents = require('../events/appointmentEvents');
const { DOCTORS } = require('../scripts/seed');
const { startServer } = require('../server');

test('MediSlot HTTP smoke test against MongoDB', { timeout: 30000 }, async (t) => {
  const dbName = `medislot_smoke_${randomUUID().replaceAll('-', '')}`;
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const logs = [];
  const log = console.log;
  const errorLog = console.error;
  console.log = (...args) => { logs.push(args.join(' ')); log(...args); };
  console.error = (...args) => { logs.push(args.join(' ')); errorLog(...args); };
  let server;
  t.after(async () => {
    console.log = log;
    console.error = errorLog;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  });

  const started = await startServer({
    port: 0, dbName, uri: process.env.SMOKE_MONGO_URI ?? 'mongodb://127.0.0.1:27017',
  });
  ({ server } = started);
  const { database } = started;
  assert.equal(database.slotMode, 'partial unique');
  assert.deepEqual(database.appointmentIndexes.map((index) => index.name).sort(),
    ['_id_', 'appointmentNo_1', 'doctor_slot', 'patientId_1_date_-1']);
  console.log('[INDEXES]', JSON.stringify(database.appointmentIndexes));

  const password = randomBytes(20).toString('hex');
  const doctorEmail = 'doctor@smoke.medislot.example';
  await Doctor.insertMany(DOCTORS);
  await User.create({
    name: 'Smoke Doctor', email: doctorEmail, role: 'doctor',
    phone: '9000000011', password: await bcrypt.hash(password, 12),
  });

  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  async function request(method, path, status, { body, raw, token, origin } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (origin) headers.Origin = origin;
    if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + path, {
      method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const result = await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${result.message}`);
    assert.equal(result.success, status < 400);
    assert.equal(typeof result.message, 'string');
    return { data: result.data, headers: response.headers, result };
  }

  const patient = { name: 'Smoke Patient', email: ' Patient@smoke.medislot.example ', phone: '9000000012', password };
  const registration = await request('POST', '/auth/register', 201, { body: { ...patient, role: 'admin' } });
  assert.deepEqual(Object.keys(registration.data).sort(), ['_id', 'email', 'name', 'phone', 'role']);
  assert.equal(registration.data.role, 'patient');
  assert.equal(registration.data.email, 'patient@smoke.medislot.example');
  assert.equal((await request('POST', '/auth/register', 409, { body: patient })).result.message,
    'Email already registered');
  await request('POST', '/auth/register', 409, { body: { ...patient, email: patient.email.toUpperCase() } });
  await request('POST', '/auth/register', 400);
  await request('POST', '/auth/login', 400);
  const invalidPhone = await request('POST', '/auth/register', 400, { body: { ...patient, phone: '123' } });
  assert.equal(invalidPhone.result.message, 'Validation failed');
  assert.deepEqual(invalidPhone.result.errors, ['Phone must contain exactly 10 digits']);
  const invalidEmail = await request('POST', '/auth/register', 400, { body: { ...patient, email: 'invalid' } });
  assert.deepEqual(invalidEmail.result.errors, ['Enter a valid email address']);
  const registered = await User.findById(registration.data._id);
  assert.equal(registered.password, undefined);
  assert.ok(registered.createdAt instanceof Date && registered.updatedAt instanceof Date);
  const withHash = await User.findById(registration.data._id).select('+password');
  assert.notEqual(withHash.password, password);
  assert.ok(await bcrypt.compare(password, withHash.password));
  const other = { ...patient, email: 'other@smoke.medislot.example', phone: '9000000013' };
  await request('POST', '/auth/register', 201, { body: other });
  const login = async (email) => (await request('POST', '/auth/login', 200, { body: { email, password } })).data;
  const patientLogin = await login(patient.email);
  const { token } = patientLogin;
  const otherToken = (await login(other.email)).token;
  const doctorToken = (await login(doctorEmail)).token;
  assert.deepEqual(patientLogin.user, registration.data);
  const claims = jwt.decode(token);
  assert.equal(claims.id, registration.data._id);
  assert.equal(claims.role, 'patient');
  assert.equal(claims.exp - claims.iat, 3600);
  await request('POST', '/auth/login', 401, { body: { email: patient.email, password: randomBytes(8).toString('hex') } });
  await request('GET', '/appointments/my', 401);
  await request('GET', '/appointments/my', 401, { token: 'invalid' });
  const expired = jwt.sign({ id: claims.id, role: claims.role }, process.env.JWT_SECRET, { expiresIn: -1 });
  await request('GET', '/appointments/my', 401, { token: expired });
  const wrongAlgorithm = jwt.sign({ id: claims.id, role: claims.role }, process.env.JWT_SECRET, {
    algorithm: 'HS384', expiresIn: 60,
  });
  await request('GET', '/appointments/my', 401, { token: wrongAlgorithm });
  for (const payload of [
    { id: claims.id, role: claims.role },
    { id: 'invalid', role: claims.role, exp: claims.exp },
    { id: claims.id, role: 'invalid', exp: claims.exp },
    { id: claims.id, role: claims.role, exp: null },
  ]) {
    const signed = jwt.sign(JSON.stringify(payload), process.env.JWT_SECRET);
    await request('GET', '/appointments/my', 401, { token: signed });
  }
  await request('POST', '/auth/login', 400, { raw: '{"email":' });
  await request('GET', '/unknown', 404);
  console.log('[CHECK] Registration, role, duplicate email, login, JWT and error handling passed');

  const origin = 'http://127.0.0.1:4173';
  const first = await request('GET', '/doctors', 200, { origin });
  assert.equal(first.headers.get('x-cache'), 'MISS');
  assert.equal(first.headers.get('access-control-allow-origin'), origin);
  assert.equal(first.headers.get('access-control-expose-headers'), 'X-Cache');
  assert.equal(cache.options.stdTTL, 60);
  assert.ok(cache.getTtl('doctors:all') - Date.now() > 59000);
  assert.equal(first.data.length, 3);
  const meera = first.data.find((doctor) => doctor.name === 'Dr. Meera Shah');
  const aro = first.data.find((doctor) => doctor.name === 'Dr. Aarav Patel');
  const nisha = first.data.find((doctor) => doctor.name === 'Dr. Nisha Desai');
  const doctorPath = `/doctors/${aro._id}`;
  assert.equal((await request('GET', '/doctors', 200)).headers.get('x-cache'), 'HIT');
  await request('PATCH', doctorPath, 403, { token, body: { isAvailable: false } });
  await request('PATCH', doctorPath, 400, { token: doctorToken, body: { isAvailable: 'false' } });
  await request('PATCH', doctorPath, 400, { token: doctorToken, body: [] });
  await request('PATCH', '/doctors/invalid', 400, { token: doctorToken });
  const explicit = await request('PATCH', doctorPath, 200, { token: doctorToken, body: { isAvailable: false } });
  assert.equal(explicit.data.isAvailable, false);
  const refreshed = await request('GET', '/doctors', 200);
  assert.equal(refreshed.headers.get('x-cache'), 'MISS');
  assert.equal(refreshed.data.find((doctor) => doctor._id === aro._id).isAvailable, false);
  assert.equal((await request('PATCH', doctorPath, 200, { token: doctorToken })).data.isAvailable, true);
  const toggles = await Promise.all([1, 2].map(() => request('PATCH', doctorPath, 200, { token: doctorToken })));
  assert.deepEqual(toggles.map(({ data }) => data.isAvailable).sort(), [false, true]);
  assert.equal((await Doctor.findById(aro._id)).isAvailable, true);
  const staleDoctors = await Doctor.find().lean();
  let releaseRead;
  let notifyRead;
  const readStarted = new Promise((resolve) => { notifyRead = resolve; });
  const pendingResult = new Promise((resolve) => { releaseRead = resolve; });
  const staleFind = t.mock.method(Doctor, 'find', () => ({
    select: () => ({ lean: () => { notifyRead(); return pendingResult; } }),
  }));
  const overlapping = request('GET', '/doctors', 200);
  try {
    await readStarted;
    await request('PATCH', doctorPath, 200, { token: doctorToken, body: { isAvailable: false } });
  } finally {
    staleFind.mock.restore();
    releaseRead(staleDoctors);
    await overlapping;
  }
  const afterOverlap = await request('GET', '/doctors', 200);
  assert.equal(afterOverlap.headers.get('x-cache'), 'MISS');
  assert.equal(afterOverlap.data.find(doctor => doctor._id === aro._id).isAvailable, false);
  console.log('[CHECK] The cache has a 60-second TTL and an overlapping stale read did not refill it');
  console.log('[CHECK] CORS, doctor authorization, boolean validation, bodyless toggle and cache MISS/HIT/MISS passed');

  const upcoming = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const valid = { doctorId: meera._id, date: upcoming, timeSlot: '09:00', visitType: 'video' };
  const book = (status, body = valid, auth = token) => request('POST', '/appointments', status, { body, token: auth });
  await book(403, valid, doctorToken);
  await request('POST', '/appointments', 400, { token });
  await book(400, { ...valid, doctorId: nisha._id });
  await book(400, { ...valid, doctorId: new mongoose.Types.ObjectId().toString() });
  const lookup = t.mock.method(Doctor, 'findById');
  try {
    for (const invalid of [
      { date: '2099-02-30' }, { date: '2100-02-29' }, { date: '2099-2-03' },
      { date: '2099-02-03T00:00:00Z' }, { date: '2000-01-01' }, { doctorId: 'invalid' },
      { timeSlot: '08:00' }, { visitType: false },
    ]) await book(400, { ...valid, ...invalid });
    assert.equal(lookup.mock.callCount(), 0);
  } finally {
    lookup.mock.restore();
  }

  const { data: appointment } = await book(201, {
    ...valid, fee: 1, patientId: new mongoose.Types.ObjectId(), appointmentNo: 'supplied', status: 'completed',
  });
  assert.equal(appointment.fee, 400);
  assert.equal(appointment.patientId, registration.data._id);
  assert.equal(appointment.date, `${upcoming}T00:00:00.000Z`);
  assert.equal(appointment.status, 'booked');
  assert.match(appointment.appointmentNo, /^MS\d+$/);
  await book(409);
  const reminderDeadline = Date.now() + 5000;
  const reminderLine = `[REMINDER] done ${appointment.appointmentNo}`;
  while (!logs.some((line) => line.includes(reminderLine)) && Date.now() < reminderDeadline) await setTimeout(20);
  const requestLineIndex = logs.findIndex((line) => line.startsWith('[POST] [/api/v1/appointments] [201]'));
  const reminderStart = logs.findIndex((line) => line.includes(`[REMINDER] start ${appointment.appointmentNo}`));
  const reminderDone = logs.findIndex((line) => line.includes(reminderLine));
  assert.ok(requestLineIndex >= 0 && reminderStart >= 0 && reminderDone > reminderStart && reminderDone > requestLineIndex);
  assert.ok(Date.parse(logs[reminderDone].split(' ')[0]) - Date.parse(logs[reminderStart].split(' ')[0]) >= 1900);
  console.log('[CHECK] Input validation, fee, ignored fields, double-booking and response-before-reminder passed');

  const { data: my } = await request('GET', '/appointments/my', 200, { token });
  assert.equal(my.length, 1);
  assert.equal(my[0].doctorId.name, meera.name);
  assert.equal(my[0].doctorId.specialization, meera.specialization);
  assert.deepEqual((await request('GET', '/appointments/my', 200, { token: otherToken })).data, []);
  const cancel = `/appointments/${appointment._id}/cancel`;
  await request('PATCH', '/appointments/invalid/cancel', 400, { token });
  await request('PATCH', cancel, 403, { token: otherToken });
  await request('PATCH', `/appointments/${new mongoose.Types.ObjectId()}/cancel`, 404, { token });
  assert.equal((await request('PATCH', cancel, 200, { token })).data.status, 'cancelled');
  await request('PATCH', cancel, 400, { token });

  const reuse = { ...valid, visitType: 'in-person' };
  const concurrent = await Promise.all([token, otherToken].map(async (bearer) => {
    const response = await fetch(base + '/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` },
      body: JSON.stringify(reuse),
    });
    return { status: response.status, body: await response.json(), token: bearer };
  }));
  assert.deepEqual(concurrent.map((response) => response.status).sort(), [201, 409]);
  assert.equal(concurrent.find((response) => response.status === 409).body.message, 'Time slot already booked');
  const winner = concurrent.find((response) => response.status === 201);
  assert.equal(winner.body.data.fee, 500);
  console.log('[CHECK] Patient isolation, owner-only cancellation, slot reuse and simultaneous booking passed');

  const path = `/appointments/${winner.body.data._id}/status`;
  const advance = async (status, next) => request('PATCH', path, status, { token: doctorToken, body: { status: next } });
  await request('PATCH', path, 403, { token, body: { status: 'checked-in' } });
  await advance(400, 'completed');
  for (const status of ['checked-in', 'in-consultation', 'completed']) {
    assert.equal((await advance(200, status)).data.status, status);
    await advance(400, status);
  }
  await advance(400, 'checked-in');
  await request('PATCH', path, 400, { token: doctorToken });
  await request('PATCH', `/appointments/${winner.body.data._id}/cancel`, 400, { token: winner.token });
  await book(409, reuse);
  await assert.rejects(() => Appointment.create({
    ...reuse, patientId: registration.data._id, fee: 500, appointmentNo: `MS${Date.now()}123456`,
  }), (error) => error.code === 11000 && error.keyPattern?.timeSlot === 1);
  console.log('[CHECK] Status progression, completion retaining the slot, and database duplicate-key enforcement passed');

  const cancellationRace = (await book(201, { ...valid, timeSlot: '10:00' })).data;
  const race = await Promise.all([
    ['cancel', token, undefined],
    ['status', doctorToken, { status: 'checked-in' }],
  ].map(async ([action, bearer, body]) => {
    const response = await fetch(base + `/appointments/${cancellationRace._id}/${action}`, {
      method: 'PATCH', headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }));
  assert.deepEqual(race.map(response => response.status).sort(), [200, 400]);
  const winningStatus = race.find(response => response.status === 200).body.data.status;
  assert.equal((await Appointment.findById(cancellationRace._id)).status, winningStatus);
  console.log('[CHECK] Concurrent cancel and check-in applied exactly one transition');

  const originalCreate = Appointment.create;
  const collision = t.mock.method(Appointment, 'create', async () => {
    collision.mock.restore();
    throw Object.assign(new Error('Synthetic appointment number collision'), {
      code: 11000, keyPattern: { appointmentNo: 1 },
    });
  });
  let logCount = logs.filter(line => line === '[REMINDER] Processing failed').length;
  appointmentEvents.prependOnceListener('appointment-booked', () => { throw new Error(password); });
  await book(201, { ...valid, timeSlot: '10:30' });
  assert.equal(Appointment.create, originalCreate);
  assert.equal(logs.filter(line => line === '[REMINDER] Processing failed').length, ++logCount);
  appointmentEvents.once('appointment-booked', async () => { throw new Error(token); });
  await book(201, { ...valid, timeSlot: '11:00' });
  await setTimeout(20);
  assert.equal(logs.filter(line => line === '[REMINDER] Processing failed').length, ++logCount);
  const finalSlot = { ...valid, timeSlot: '11:30' };
  for (const { keyPattern, status, attempts, message } of [
    { keyPattern: { appointmentNo: 1 }, status: 500, attempts: 3, message: 'Internal server error' },
    { keyPattern: { doctorId: 1, date: 1, timeSlot: 1 }, status: 409, attempts: 1, message: 'Time slot already booked' },
    { keyPattern: { appointmentNo: 1, doctorId: 1 }, status: 500, attempts: 1, message: 'Internal server error' },
    { keyPattern: { email: 1, doctorId: 1 }, status: 500, attempts: 1, message: 'Internal server error' },
  ]) {
    const duplicate = t.mock.method(Appointment, 'create', async () => {
      throw Object.assign(new Error(password), { code: 11000, keyPattern, keyValue: { secret: token } });
    });
    try {
      assert.deepEqual((await book(status, finalSlot)).result, { success: false, message });
      assert.equal(duplicate.mock.callCount(), attempts);
    } finally {
      duplicate.mock.restore();
    }
  }
  const rejected = new mongoose.Error.ValidationError();
  rejected.addError('status', new mongoose.Error.ValidatorError({
    path: 'status', type: 'enum', value: token, message: 'Invalid status: {VALUE}',
  }));
  const invalid = t.mock.method(Appointment, 'create', async () => { throw rejected; });
  try {
    assert.deepEqual((await book(400, finalSlot)).result, {
      success: false, message: 'Validation failed', errors: ['Invalid field value'],
    });
  } finally {
    invalid.mock.restore();
  }
  for (const secret of [password, token, doctorToken, withHash.password, process.env.JWT_SECRET]) {
    assert.ok(!logs.some(line => line.includes(secret)));
  }
  console.log('[CHECK] Injected duplicate keys and listener failures produced safe responses and credential-free logs');
});
