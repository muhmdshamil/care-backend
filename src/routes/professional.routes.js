const { Router } = require('express');
const ProfessionalController = require('../controllers/professional.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = Router();

router.post('/register', ProfessionalController.register);
router.post('/login', ProfessionalController.login);

router.get('/public', ProfessionalController.listPublic);

// Public contact endpoint (no auth required)
router.post('/contact', ProfessionalController.createContactMessage);

router.use(requireAuth, requireRole('PROFESSIONAL'));
router.get('/me', ProfessionalController.me);
router.post('/availability', ProfessionalController.updateAvailability);
router.get('/requests', ProfessionalController.listSessionRequests);
router.post('/confirm/:id', ProfessionalController.confirmSession);
router.post('/reject/:id', ProfessionalController.rejectSession);

module.exports = router;
