import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { Server as IOServer } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import authRouter from './routes/auth';
import storesRouter from './routes/stores';
import devicesRouter from './routes/devices';
import ticketsRouter from './routes/tickets';

dotenv.config();
const prisma = new PrismaClient();
const app = express();
const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// attach io to app for routes to emit
app.set('io', io);

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRouter);
app.use('/api/stores', storesRouter);
app.use('/api/devices', devicesRouter);
app.use('/api/tickets', ticketsRouter);

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);
  socket.on('join-store', (storeId) => socket.join(storeId));
});

const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`Server listening on ${port}`));
