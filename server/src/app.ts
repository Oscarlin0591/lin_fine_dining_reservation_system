import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import './config/passport';
import authRoutes from './routes/authRoutes';
import reservationRoutes from './routes/reservationRoutes';
import tableRoutes from './routes/tableRoutes';
import guestRoutes from './routes/guestRoutes';

const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/host', guestRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

export default app;
