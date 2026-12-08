const { resolve } = require('node:path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDb = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DOCTORS = [
  { _id: '24d170210000000000000001', name: 'Dr. Meera Shah', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
  { _id: '24d170210000000000000002', name: 'Dr. Aarav Patel', specialization: 'Dermatology', consultationFee: 650, isAvailable: true },
  { _id: '24d170210000000000000003', name: 'Dr. Nisha Desai', specialization: 'Orthopaedics', consultationFee: 800, isAvailable: false },
];
const DOCTOR_EMAIL = 'doctor@medislot.example';

async function seed() {
  dotenv.config({ path: resolve(__dirname, '../.env'), quiet: true });
  try {
    const database = await connectDb();
    for (const { _id, ...details } of DOCTORS) {
      if (!await Doctor.exists({ _id })) {
        await Doctor.updateOne({ _id }, { $setOnInsert: details }, {
          upsert: true, runValidators: true,
        });
      }
    }

    const existing = await User.findOne({ email: DOCTOR_EMAIL }).select('role').lean();
    if (existing && existing.role !== 'doctor') {
      console.error('[SEED] Demo email belongs to a different role. Existing user preserved.');
      process.exitCode = 1;
      return;
    }
    if (!existing) {
      const password = process.env.DEMO_DOCTOR_PASSWORD;
      if (!password || Buffer.byteLength(password) < 8 || Buffer.byteLength(password) > 72) {
        console.error('[SEED] Doctors seeded. Set DEMO_DOCTOR_PASSWORD (8–72 bytes) to create the login.');
        process.exitCode = 1;
        return;
      }
      await User.create({
        email: DOCTOR_EMAIL, name: 'MediSlot Demo Doctor', phone: '9000000021', role: 'doctor',
        password: await bcrypt.hash(password, 12),
      });
    }
    console.log(`[SEED] Three doctor fixtures and ${DOCTOR_EMAIL} ready on MongoDB ${database.version}.`);
  } catch {
    console.error('[SEED] Check MongoDB configuration, database indexes and seed records.');
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) seed();

module.exports = { DOCTORS };
