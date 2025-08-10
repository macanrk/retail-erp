import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  const stores = await prisma.store.findMany({ select: { id: true, name: true, code: true, city: true, state: true, manager: true, phone: true, email: true }, take: 100 });
  const mapped = stores.map((s:any) => ({ id: s.id, name: s.name, location: [s.city, s.state].filter(Boolean).join(', '), manager: s.manager, phone: s.phone, email: s.email }));
  res.json(mapped);
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store) return res.status(404).json({ error: 'not found' });
  res.json(store);
});

router.post('/', requireAuth, async (req, res) => {
  const data = req.body;
  const store = await prisma.store.create({ data });
  res.status(201).json(store);
});

export default router;
