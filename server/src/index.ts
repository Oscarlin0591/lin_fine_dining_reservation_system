import cron from 'node-cron';
import app from './app';
import { ReservationService } from './services/ReservationService';

const PORT = process.env.PORT || 3001;

const reservationService = new ReservationService();

cron.schedule('*/5 * * * *', () => {
  const count = reservationService.processReminders();
  if (count > 0) console.log(`[CRON] Processed ${count} reminder(s)`);
});

app.listen(PORT, () => {
  console.log(`[SERVER] Running on http://localhost:${PORT}`);
});

export default app;
