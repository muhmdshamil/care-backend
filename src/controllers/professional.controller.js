const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { prisma, JWT_SECRET } = require('../config/prisma');

const ProfessionalController = {
  async register(req, res, next) {
    try {
      const { name, email, password, bio, image } = req.body;
      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) return res.status(400).json({ error: 'Email already in use' });
      const hash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({ data: { name, email, password: hash, role: 'PROFESSIONAL' } });
      await prisma.professionalProfile.create({ data: { userId: user.id, bio: bio || '', image: image || null } });
      res.status(201).json({ id: user.id, email: user.email });
    } catch (err) { next(err); }
  },
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.role !== 'PROFESSIONAL') return res.status(401).json({ error: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token });
    } catch (err) { next(err); }
  },
  async me(req, res, next) {
    try {
      const me = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, name: true, email: true, role: true, professionalProfile: true },
      });
      const availability = me?.professionalProfile?.availability
        ? JSON.parse(me.professionalProfile.availability)
        : null;
      const prof = me?.professionalProfile ? { ...me.professionalProfile, availability } : null;
      res.json({ id: me.id, name: me.name, email: me.email, role: me.role, professionalProfile: prof });
    } catch (err) { next(err); }
  },
  async updateAvailability(req, res, next) {
    try {
      const { availability } = req.body; // array or object
      const availabilityStr = availability == null ? null : JSON.stringify(availability);
      const profile = await prisma.professionalProfile.upsert({
        where: { userId: req.user.id },
        update: { availability: availabilityStr },
        create: { userId: req.user.id, bio: '', availability: availabilityStr },
      });
      res.json({ ...profile, availability: profile.availability ? JSON.parse(profile.availability) : null });
    } catch (err) { next(err); }
  },
  async listSessionRequests(req, res, next) {
    try {
      const me = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, name: true } });
      const requests = await prisma.appointment.findMany({
        where: {
          OR: [
            { professionalId: me.id },
            { AND: [{ professionalId: null }, { service: me.name }] },
          ],
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              results: {
                orderBy: { createdAt: 'desc' },
                take: 5
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
      });

      // Parse tool result data strings
      const enriched = requests.map(r => {
        if (r.user?.results) {
          r.user.results = r.user.results.map(tr => ({
            ...tr,
            data: tr.data ? JSON.parse(tr.data) : null
          }));
        }
        return r;
      });

      res.json(enriched);
    } catch (err) { next(err); }
  },
  async confirmSession(req, res, next) {
    try {
      const id = Number(req.params.id);
      const updated = await prisma.appointment.update({ where: { id }, data: { status: 'CONFIRMED' } });
      res.json(updated);
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ error: 'Appointment not found' });
      next(err);
    }
  },
  async rejectSession(req, res, next) {
    try {
      const id = Number(req.params.id);
      const updated = await prisma.appointment.update({ where: { id }, data: { status: 'REJECTED' } });
      res.json(updated);
    } catch (err) {
      if (err.code === 'P2025') return res.status(404).json({ error: 'Appointment not found' });
      next(err);
    }
  },
  async listPublic(req, res, next) {
    try {
      const pros = await prisma.user.findMany({
        where: { role: 'PROFESSIONAL' },
        select: {
          id: true,
          name: true,
          professionalProfile: {
            select: {
              bio: true,
              availability: true,
              image: true,
              shop: { select: { name: true } }
            }
          },
        },
        orderBy: { name: 'asc' },
      });
      const mapped = pros.map(p => ({
        id: p.id,
        name: p.name,
        bio: p.professionalProfile?.bio || '',
        image: p.professionalProfile?.image || null,
        shopName: p.professionalProfile?.shop?.name || null,
        availability: p.professionalProfile?.availability ? JSON.parse(p.professionalProfile.availability) : null,
      }));
      res.json(mapped);
    } catch (err) { next(err); }
  },
  async createContactMessage(req, res, next) {
    try {
      const { name, email, subject, message, phone } = req.body || {};
      if (!name || !email || !subject || !message) {
        return res.status(400).json({ error: 'Name, email, subject and message are required' });
      }
      const created = await prisma.contactMessage.create({
        data: { name, email, subject, message, phone: phone || null },
      });
      res.status(201).json(created);
    } catch (err) { next(err); }
  },
  async listContactMessages(req, res, next) {
    try {
      const items = await prisma.contactMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      res.json(items);
    } catch (err) { next(err); }
  },
};

module.exports = ProfessionalController;
