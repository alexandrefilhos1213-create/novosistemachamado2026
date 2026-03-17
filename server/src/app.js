import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.routes.js';
import ticketsRoutes from './routes/tickets.routes.js';
import metricsRoutes from './routes/metrics.routes.js';
import { attachAuth } from './middlewares/auth.middleware.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());
app.use(attachAuth);
app.use(express.static(path.join(__dirname, '..', '..', 'public')));

app.use('/api', authRoutes);
app.use('/api', ticketsRoutes);
app.use('/api', metricsRoutes);
app.use('/api/*', notFoundHandler);
app.use(errorHandler);

export default app;
