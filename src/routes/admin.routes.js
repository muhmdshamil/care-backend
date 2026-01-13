const { Router } = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const AdminController = require('../controllers/admin.controller');

const router = Router();

router.post('/login', AdminController.login);
router.post('/seed', AdminController.seedInitialAdmin); // temporary helper

router.use(requireAuth, requireRole('ADMIN'));
router.get('/dashboard', AdminController.dashboard);
router.post('/content', AdminController.createContent);
router.put('/content/:id', AdminController.updateContent);
router.delete('/content/:id', AdminController.deleteContent);

module.exports = router;
