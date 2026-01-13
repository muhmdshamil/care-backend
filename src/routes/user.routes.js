const { Router } = require('express');
const UserController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/auth');

const router = Router();

router.post('/register', UserController.register);
router.post('/login', UserController.login);
  
router.use(requireAuth);
router.get('/me', UserController.me);
router.put('/me', UserController.updateMe);
router.post('/change-password', UserController.changePassword);
router.get('/content', UserController.listContent);
router.post('/forum', UserController.createForumPost);
router.get('/forum', UserController.listForumPosts);
router.post('/tools/result', UserController.saveToolResult);
router.get('/tools/result', UserController.myToolResults);
router.get('/appointments/notifications', UserController.appointmentNotifications);

module.exports = router;
