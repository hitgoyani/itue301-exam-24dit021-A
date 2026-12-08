const { setTimeout } = require('node:timers/promises');
const appointmentEvents = require('../events/appointmentEvents');

async function simulateReminder({ appointmentNo }) {
  console.log(`${new Date().toISOString()} [REMINDER] start ${appointmentNo}`);
  await setTimeout(2000);
  console.log(`${new Date().toISOString()} [REMINDER] done ${appointmentNo}`);
}

function logEventError() {
  console.error('[REMINDER] Processing failed');
}

module.exports = function registerReminderListener() {
  if (!appointmentEvents.listeners('appointment-booked').includes(simulateReminder)) {
    appointmentEvents.on('error', logEventError);
    appointmentEvents.on('appointment-booked', simulateReminder);
  }
};
