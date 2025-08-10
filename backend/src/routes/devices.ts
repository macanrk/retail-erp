import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

router.get('/:id', async (req, res) => {
  // get device by id
  const { id } = req.params;
  const d = await prisma.device.findUnique({ where: { id } });
  if (!d) return res.status(404).json({ error: 'not found' });
  res.json(d);
});

router.get('/store/:storeId', async (req, res) => {
  const { storeId } = req.params;
  const devices = await prisma.device.findMany({ where: { storeId } });
  res.json(devices);
});

router.post('/store/:storeId', requireAuth, async (req, res) => {
  const { storeId } = req.params;
  const payload = req.body;
  const device = await prisma.device.create({ data: { ...payload, storeId } });
  // emit socket event
  const io = req.app.get('io');
  io.to(storeId).emit('device-updated', device);
  res.status(201).json(device);
});

export default router;
