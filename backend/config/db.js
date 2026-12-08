const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { SLOT_INDEX, SLOT_INDEX_NAME, OCCUPIED_STATUSES } = require('../utils/constants');

const PARTIAL_FILTER = { status: { $in: OCCUPIED_STATUSES } };

function isSlotKey(index) {
  return JSON.stringify(index.key) === JSON.stringify(SLOT_INDEX);
}

function isOrdinarySlotIndex(index) {
  return isSlotKey(index) && !index.unique && !index.partialFilterExpression &&
    !index.sparse && !index.hidden && index.expireAfterSeconds === undefined;
}

function isUniqueSlotIndex(index) {
  const filter = index.partialFilterExpression;
  const statuses = filter?.status?.$in;
  return isSlotKey(index) && index.unique === true && Object.keys(filter ?? {}).length === 1 &&
    Object.keys(filter?.status ?? {}).length === 1 && Array.isArray(statuses) &&
    JSON.stringify([...statuses].sort()) === JSON.stringify([...OCCUPIED_STATUSES].sort());
}

async function connectDb(uri = process.env.MONGO_URI, dbName) {
  if (!uri) throw new Error('Set MONGO_URI in backend/.env');
  await mongoose.connect(uri, { dbName, autoIndex: true, autoCreate: true, serverSelectionTimeoutMS: 5000 });
  const { version } = await mongoose.connection.db.command({ buildInfo: 1 });
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);

  const existing = await Appointment.listIndexes();
  const slotIndexes = existing.filter((index) => index.name === SLOT_INDEX_NAME || isSlotKey(index));
  if (slotIndexes.length > 1 ||
      (slotIndexes.length === 1 && !isUniqueSlotIndex(slotIndexes[0]) &&
        !isOrdinarySlotIndex(slotIndexes[0]))) {
    const error = new Error('Conflicting MongoDB slot index requires inspection');
    error.code = 'SLOT_INDEX_CONFLICT';
    throw error;
  }

  if (!slotIndexes.length) {
    try {
      await Appointment.collection.createIndex(SLOT_INDEX, {
        name: SLOT_INDEX_NAME, unique: true, partialFilterExpression: PARTIAL_FILTER,
      });
    } catch (error) {
      const unsupportedFilter = [2, 67].includes(error.code) &&
        /partial/i.test(error.message) && /unsupported|not supported/i.test(error.message);
      if (!unsupportedFilter) throw error;
      await Appointment.collection.createIndex(SLOT_INDEX, { name: SLOT_INDEX_NAME });
    }
  }

  const appointmentIndexes = await Appointment.listIndexes();
  const verified = appointmentIndexes.filter(isSlotKey);
  if (verified.length !== 1 || (!isUniqueSlotIndex(verified[0]) && !isOrdinarySlotIndex(verified[0]))) {
    throw new Error('Could not verify the MongoDB slot index');
  }
  const slotMode = isUniqueSlotIndex(verified[0])
    ? 'partial unique' : 'ordinary (concurrent booking uniqueness is not guaranteed)';
  return { version, slotMode, appointmentIndexes };
}

module.exports = connectDb;
