const { EventEmitter } = require('node:events');

class AppointmentEvents extends EventEmitter {
  constructor() {
    super({ captureRejections: true });
  }
}

module.exports = new AppointmentEvents();
