import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const t = await prisma.ticket.findUnique({ where: { id } });
  if (!t) return res.status(404).json({ error: 'not found' });
  res.json(t);
});

router.get('/store/:storeId', async (req, res) => {
  const { storeId } = req.params;
  const tickets = await prisma.ticket.findMany({ where: { storeId } });
  res.json(tickets);
});

router.post('/store/:storeId', requireAuth, async (req, res) => {
  const { storeId } = req.params;
  const { title, description, priority, deviceId } = req.body;
  const ticket = await prisma.ticket.create({ data: { storeId, title, description, priority: priority || 'medium', deviceId, createdBy: req.user?.userId } });
  const io = req.app.get('io');
  io.to(storeId).emit('ticket-created', ticket);
  res.status(201).json(ticket);
});

router.put('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  const ticket = await prisma.ticket.update({ where: { id }, data });
  const io = req.app.get('io');
  io.to(ticket.storeId).emit('ticket-updated', ticket);
  res.json(ticket);
});

export default router;
