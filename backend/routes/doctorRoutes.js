const router = require('express').Router();
const { listDoctors, updateDoctor } = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

router.get('/', listDoctors);
router.patch('/:id', authGuard, authorize('doctor'), updateDoctor);

module.exports = router;
