const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { prisma, JWT_SECRET } = require('../config/prisma');

const AdminController = {
  async seedInitialAdmin(req, res, next) {
    try {
      const exists = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      if (exists) return res.json({ ok: true, message: 'Admin exists' });
      const password = await bcrypt.hash('admin123', 10);
      const admin = await prisma.user.create({
        data: { name: 'Admin', email: 'admin@mindcare.dev', password, role: 'ADMIN' },
      });
      res.json({ ok: true, admin });
    } catch (err) { next(err); }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.role !== 'ADMIN') return res.status(401).json({ error: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token });
    } catch (err) { next(err); }
  },

  async dashboard(req, res, next) {
    try {
      const [users, pros, posts] = await Promise.all([
        prisma.user.count({ where: { role: 'USER' } }),
        prisma.user.count({ where: { role: 'PROFESSIONAL' } }),
        prisma.forumPost.count(),
      ]);
      res.json({ users, professionals: pros, posts });
    } catch (err) { next(err); }
  },

  async createContent(req, res, next) {
    try {
      const { title, body } = req.body;
      const content = await prisma.content.create({ data: { title, body, authorId: req.user.id } });
      res.status(201).json(content);
    } catch (err) { next(err); }
  },

  async updateContent(req, res, next) {
    try {
      const id = Number(req.params.id);
      const { title, body } = req.body;
      const updated = await prisma.content.update({ where: { id }, data: { title, body } });
      res.json(updated);
    } catch (err) { next(err); }
  },

  async deleteContent(req, res, next) {
    try {
      const id = Number(req.params.id);
      await prisma.content.delete({ where: { id } });
      res.status(204).send();
    } catch (err) { next(err); }
  },
};

module.exports = AdminController;
