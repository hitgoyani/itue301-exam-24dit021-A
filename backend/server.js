const { resolve } = require('node:path');
const { once } = require('node:events');
const dotenv = require('dotenv');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDb = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const registerReminderListener = require('./listeners/reminderListener');

dotenv.config({ path: resolve(__dirname, '.env'), quiet: true });

const app = express();
app.use(requestLogger);
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173'],
  exposedHeaders: ['X-Cache'],
}));
app.use(express.json());
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/doctors', require('./routes/doctorRoutes'));
app.use('/api/v1/appointments', require('./routes/appointmentRoutes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint not found' }));
app.use(errorHandler);

async function startServer({ port = Number(process.env.PORT || 5000), uri, dbName } = {}) {
  if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET in backend/.env');
  const database = await connectDb(uri, dbName);
  registerReminderListener();
  const server = app.listen(port, '127.0.0.1');
  await once(server, 'listening');
  console.log(`[DATABASE] MongoDB ${database.version}; slot index: ${database.slotMode}`);
  console.log(`[SERVER] http://localhost:${server.address().port}/api/v1`);
  return { server, database };
}

if (require.main === module) {
  startServer().catch(async (error) => {
    const code = /^[A-Za-z0-9_]+$/.test(String(error.code ?? '')) ? ` (code ${error.code})` : '';
    console.error(`[STARTUP] Health check failed${code}. Check the port, environment and database indexes.`);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
}

module.exports = { startServer };
