const router = require('express').Router();
const controller = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

router.post('/', authGuard, authorize('patient'), validateAppointment, controller.createAppointment);
router.get('/my', authGuard, authorize('patient'), controller.listMyAppointments);
router.patch('/:id/cancel', authGuard, controller.cancelAppointment);
router.patch('/:id/status', authGuard, authorize('doctor'), controller.updateStatus);

module.exports = router;
