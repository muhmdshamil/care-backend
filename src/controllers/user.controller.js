const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { prisma, JWT_SECRET } = require('../config/prisma');

const UserController = {
  async register(req, res, next) {
    try {
      const { name, email, password, confirmPassword } = req.body;
      if (!name || !email || !password || !confirmPassword) {
        return res.status(400).json({ error: 'Name, email, password and confirm password are required' });
      }
      if (password !== confirmPassword) {
        return res.status(400).json({ error: 'Passwords do not match' });
      }
      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) return res.status(400).json({ error: 'Email already in use' });
      const hash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({ data: { name, email, password: hash, role: 'USER' } });
      res.status(201).json({ id: user.id, email: user.email });
    } catch (err) { next(err); }
  },
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.role !== 'USER') return res.status(401).json({ error: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token });
    } catch (err) { next(err); }
  },
  async me(req, res, next) {
    try {
      const me = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, name: true, email: true, role: true } });
      res.json(me);
    } catch (err) { next(err); }
  },
  async listContent(req, res, next) {
    try {
      const items = await prisma.content.findMany({ orderBy: { createdAt: 'desc' } });
      res.json(items);
    } catch (err) { next(err); }
  },
  async createForumPost(req, res, next) {
    try {
      const { content, anonymous } = req.body;
      const post = await prisma.forumPost.create({ data: { content, authorId: req.user.id, anonymous: !!anonymous } });
      res.status(201).json(post);
    } catch (err) { next(err); }
  },
  async listForumPosts(req, res, next) {
    try {
      const posts = await prisma.forumPost.findMany({
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { id: true, name: true } } },
      });
      res.json(posts);
    } catch (err) { next(err); }
  },
  async saveToolResult(req, res, next) {
    try {
      const { type, score, data } = req.body;
      const dataStr = data == null ? null : JSON.stringify(data);
      const result = await prisma.toolResult.create({ data: { type, score, data: dataStr, userId: req.user.id } });
      res.status(201).json(result);
    } catch (err) { next(err); }
  },
  async myToolResults(req, res, next) {
    try {
      const results = await prisma.toolResult.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
      const parsed = results.map(r => ({ ...r, data: r.data ? JSON.parse(r.data) : null }));
      res.json(parsed);
    } catch (err) { next(err); }
  },
  async appointmentNotifications(req, res, next) {
    try {
      const me = await prisma.user.findUnique({ where: { id: req.user.id }, select: { email: true } })
      const items = await prisma.appointment.findMany({
        where: {
          status: { in: ['APPROVED', 'CONFIRMED'] },
          OR: [
            { userId: req.user.id },
            me?.email ? { email: me.email } : { id: -1 }
          ],
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, date: true, time: true, tokenNumber: true, service: true }
      });
      res.json({ notifications: items });
    } catch (err) { next(err); }
  },
  async updateMe(req, res, next) {
    try {
      const { name, email } = req.body;
      const data = {};
      if (name != null) data.name = name;
      if (email != null) {
        const exists = await prisma.user.findUnique({ where: { email } });
        if (exists && exists.id !== req.user.id) {
          return res.status(400).json({ error: 'Email already in use' });
        }
        data.email = email;
      }
      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data,
        select: { id: true, name: true, email: true, role: true },
      });
      res.json(updated);
    } catch (err) { next(err); }
  },
  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new password are required' });
      }
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      const ok = await bcrypt.compare(currentPassword, user.password);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });
      const hash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({ where: { id: req.user.id }, data: { password: hash } });
      res.json({ success: true });
    } catch (err) { next(err); }
  },
};

module.exports = UserController;
