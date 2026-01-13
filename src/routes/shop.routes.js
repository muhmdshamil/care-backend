const express = require('express');
const router = express.Router();
const ShopController = require('../controllers/shop.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

// Shop Login
router.post('/login', ShopController.login);

// Admin only: Create a shop
router.post('/', requireAuth, requireRole('ADMIN'), ShopController.createShop);

// Public or Admin: List shops
router.get('/', ShopController.listShops);

// Shop Owner: Get my shop details
router.get('/my-shop', requireAuth, requireRole('SHOP_OWNER'), ShopController.myShop);

// Shop Owner: Add professional to their shop
router.post('/professionals', requireAuth, requireRole('SHOP_OWNER'), ShopController.addProfessional);

// Public/User: Get specific shop
router.get('/:id', ShopController.getShopById);

// Shop Owner: List all contact messages
router.get('/messages/all', requireAuth, requireRole('SHOP_OWNER'), ShopController.listContactMessages);

// Shop Owner: Update professional
router.put('/professionals/:id', requireAuth, requireRole('SHOP_OWNER'), ShopController.updateProfessional);

// Shop Owner: List all appointments
router.get('/appointments/all', requireAuth, requireRole('SHOP_OWNER'), ShopController.listShopAppointments);

module.exports = router;
