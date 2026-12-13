
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { CLIENT_ORIGIN } from './config/env.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import incidentRouter from './routes/incidents.js';
import userRouter from './routes/users.js';
import dashboardRouter from './routes/dashboard.js';
import activityRouter from './routes/activities.js';
import errorHandler from './middlewares/errorHandler.js';
const app = express();

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(helmet());
app.use(express.json());

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/incidents', incidentRouter);
app.use('/api/users', userRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/activities', activityRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

app.use(errorHandler);

export default app;
