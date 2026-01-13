const { prisma } = require('../config/prisma');

async function create(req, res, next) {
  try {
    const { name, phone, email = null, service, date, time, notes = '', professionalId = null } = req.body || {};
    if (!name || !phone || !service || !date || !time) {
      return res.status(400).json({ error: 'Missing required fields: name, phone, service, date, time' });
    }
    const appt = await prisma.appointment.create({
      data: {
        name,
        phone,
        email,
        service,
        date,
        time,
        notes,
        professionalId: professionalId == null ? null : Number(professionalId),
        status: 'PENDING',
        userId: req.user?.id ? Number(req.user.id) : null,
      },
    });
    return res.status(201).json({ success: true, appointment: appt });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const appointments = await prisma.appointment.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json({ appointments });
  } catch (err) { next(err); }
}

async function approve(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid id' });
    let { tokenNumber } = req.body || {};
    if (tokenNumber == null || Number.isNaN(Number(tokenNumber))) {
      // generate random token between 1 and 100
      tokenNumber = Math.floor(Math.random() * 100) + 1;
    } else {
      tokenNumber = Number(tokenNumber);
      if (tokenNumber > 100) tokenNumber = 100;
      if (tokenNumber < 1) tokenNumber = 1;
    }
    const appt = await prisma.appointment.update({
      where: { id },
      data: {
        status: 'APPROVED',
        tokenNumber,
        notified: false,
      },
    });
    return res.json({ success: true, appointment: appt });
  } catch (err) { next(err); }
}

module.exports = { create, list, approve };
