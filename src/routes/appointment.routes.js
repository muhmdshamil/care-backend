const { Router } = require('express');
const AppointmentController = require('../controllers/appointment.controller');
const { requireAuth, requireRole, optionalAuth } = require('../middleware/auth');

const router = Router();

router.post('/', optionalAuth, AppointmentController.create);
router.get('/', AppointmentController.list);

// Professional approves an appointment and assigns a token number
router.post('/:id/approve', requireAuth, requireRole('PROFESSIONAL'), AppointmentController.approve);

module.exports = router;
