const { Router } = require('express');
const adminRoutes = require('./admin.routes');
const userRoutes = require('./user.routes');
const professionalRoutes = require('./professional.routes');
const appoinmentRoutes = require('./appointment.routes');
const aiRoutes = require('./ai.routes');
const shopRoutes = require('./shop.routes');

const router = Router();

router.use('/admin', adminRoutes);
router.use('/users', userRoutes);
router.use('/professionals', professionalRoutes);
router.use('/appoinment', appoinmentRoutes);
router.use('/ai', aiRoutes);
router.use('/shops', shopRoutes);

module.exports = router;
