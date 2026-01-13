const { prisma, JWT_SECRET } = require('../config/prisma');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const ShopController = {
    // Login for shop owners
    async login(req, res, next) {
        try {
            const { email, password } = req.body;
            const user = await prisma.user.findUnique({ where: { email } });
            if (!user || user.role !== 'SHOP_OWNER') {
                return res.status(401).json({ error: 'Invalid credentials' });
            }
            const ok = await bcrypt.compare(password, user.password);
            if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
            const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
            res.json({ token });
        } catch (err) { next(err); }
    },

    // Create a shop (Admin Only)
    async createShop(req, res, next) {
        try {
            const { name, ownerEmail, ownerName, ownerPassword, description } = req.body;
            if (!name || !ownerEmail) {
                return res.status(400).json({ error: 'Shop name and owner email are required' });
            }

            let owner = await prisma.user.findUnique({ where: { email: ownerEmail } });

            if (!owner) {
                if (!ownerName || !ownerPassword) {
                    return res.status(400).json({ error: 'Owner user does not exist. Please provide owner name and password to create a new one.' });
                }
                const hash = await bcrypt.hash(ownerPassword, 10);
                owner = await prisma.user.create({
                    data: {
                        name: ownerName,
                        email: ownerEmail,
                        password: hash,
                        role: 'SHOP_OWNER'
                    }
                });
            } else {
                // Update owner role to SHOP_OWNER
                await prisma.user.update({
                    where: { id: owner.id },
                    data: { role: 'SHOP_OWNER' }
                });
            }

            const shop = await prisma.shop.create({
                data: {
                    name,
                    description,
                    ownerId: owner.id
                }
            });

            res.status(201).json(shop);
        } catch (err) {
            if (err.code === 'P2002' && err.meta?.target?.includes('ownerId')) {
                return res.status(400).json({ error: 'This user already owns a shop' });
            }
            next(err);
        }
    },

    // Add professional to shop (Shop Owner Only)
    async addProfessional(req, res, next) {
        try {
            const { name, email, password, bio, image } = req.body;
            const ownerId = req.user.id; // From auth middleware

            if (!name || !email || !password) {
                return res.status(400).json({ error: 'Name, email and password are required' });
            }

            // Check if user is actually a shop owner
            const shop = await prisma.shop.findUnique({
                where: { ownerId: ownerId }
            });

            if (!shop) {
                return res.status(403).json({ error: 'You do not own a shop' });
            }

            const hash = await bcrypt.hash(password, 10);

            // Create professional user
            const user = await prisma.user.create({
                data: {
                    name,
                    email,
                    password: hash,
                    role: 'PROFESSIONAL'
                }
            });

            // Create professional profile linked to the shop
            const profile = await prisma.professionalProfile.create({
                data: {
                    userId: user.id,
                    bio: bio || '',
                    image: image || null,
                    shopId: shop.id
                }
            });

            res.status(201).json({ user, profile });
        } catch (err) {
            if (err.code === 'P2002') {
                return res.status(400).json({ error: 'Email already in use' });
            }
            next(err);
        }
    },

    // Update professional (Shop Owner Only)
    async updateProfessional(req, res, next) {
        try {
            const { id } = req.params; // ProfessionalProfile ID
            const { name, bio, image } = req.body;
            const ownerId = req.user.id;

            const profile = await prisma.professionalProfile.findUnique({
                where: { id: parseInt(id) },
                include: { shop: true }
            });

            if (!profile || profile.shop.ownerId !== ownerId) {
                return res.status(403).json({ error: 'Unauthorized to update this specialist' });
            }

            const updatedProfile = await prisma.professionalProfile.update({
                where: { id: parseInt(id) },
                data: { bio, image },
                include: { user: true }
            });

            if (name) {
                await prisma.user.update({
                    where: { id: updatedProfile.userId },
                    data: { name }
                });
            }

            res.json(updatedProfile);
        } catch (err) { next(err); }
    },

    // List all appointments for the shop
    async listShopAppointments(req, res, next) {
        try {
            const shop = await prisma.shop.findUnique({
                where: { ownerId: req.user.id },
                include: { professionals: true }
            });

            if (!shop) return res.status(403).json({ error: 'Shop not found' });

            const proIds = shop.professionals.map(p => p.userId);

            const appointments = await prisma.appointment.findMany({
                where: { professionalId: { in: proIds } },
                include: { user: { select: { name: true } } },
                orderBy: { createdAt: 'desc' }
            });

            res.json(appointments);
        } catch (err) { next(err); }
    },

    // List all shops (Public or Admin)
    async listShops(req, res, next) {
        try {
            const shops = await prisma.shop.findMany({
                include: {
                    owner: { select: { name: true, email: true } },
                    professionals: {
                        include: { user: { select: { name: true, email: true } } }
                    }
                }
            });
            res.json(shops);
        } catch (err) {
            next(err);
        }
    },

    // Get my shop (Shop Owner)
    async myShop(req, res, next) {
        try {
            const shop = await prisma.shop.findUnique({
                where: { ownerId: req.user.id },
                include: {
                    professionals: {
                        include: { user: { select: { id: true, name: true, email: true } } }
                    }
                }
            });
            if (!shop) return res.status(404).json({ error: 'Shop not found' });
            res.json(shop);
        } catch (err) {
            next(err);
        }
    },

    async getShopById(req, res, next) {
        try {
            const { id } = req.params;
            const shop = await prisma.shop.findUnique({
                where: { id: parseInt(id) },
                include: {
                    professionals: {
                        include: { user: { select: { id: true, name: true, email: true } } }
                    }
                }
            });
            if (!shop) return res.status(404).json({ error: 'Shop not found' });
            res.json(shop);
        } catch (err) {
            next(err);
        }
    },

    async listContactMessages(req, res, next) {
        try {
            const items = await prisma.contactMessage.findMany({
                orderBy: { createdAt: 'desc' },
                take: 100,
            });
            res.json(items);
        } catch (err) { next(err); }
    }
};

module.exports = ShopController;
