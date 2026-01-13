const { prisma } = require('../config/prisma');

let connected = false;

async function connect() {
  if (connected) {
    console.log('[DB] Prisma already connected');
    return prisma;
  }
  await prisma.$connect();
  connected = true;
  console.log('[DB] Database connected');
  return prisma;
}

async function disconnect() {
  if (!connected) {
    console.log('[DB] Prisma not connected; nothing to disconnect');
    return;
  }
  await prisma.$disconnect();
  connected = false;
  console.log('[DB] Database disconnected');
}

async function healthCheck() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { prisma, connect, disconnect, healthCheck };
