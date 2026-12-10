import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';


import userRoutes from './routes/user.route.js';
import auditionPostRoutes from './routes/auditionpost.route.js';
import applicationRoutes from './routes/application.routes.js';
import endorsementRoutes from './routes/endorsement.routes.js';
import messageRoutes from './routes/message.route.js';
import conversationRoutes from './routes/conversation.route.js';
import favoriteRoutes from './routes/favorite.route.js';
import reportRoutes from './routes/report.route.js';
import publicRoutes from './routes/public.route.js';
import shareRoutes from './routes/share.route.js';
import telegramRoutes from './routes/telegram.route.js';
import mediaRoutes from './routes/media.route.js';
import verificationRoutes from './routes/verification.route.js';
import flagRoutes from './routes/flag.route.js';
import projectRoutes from './routes/project.route.js';

import { errorHandler, notFound } from './middlewares/error.js';

dotenv.config();

const app = express();
const webAppOrigin = new URL(
  process.env.WEB_APP_URL || 'http://localhost:5173'
).origin;

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      try {
        return callback(null, new URL(origin).origin === webAppOrigin);
      } catch {
        return callback(null, false);
      }
    },
  })
);
app.use(express.json());

app.use('/users', userRoutes);
app.use('/auditionposts', auditionPostRoutes);
app.use('/applications', applicationRoutes);
app.use('/endorsements', endorsementRoutes);
app.use('/messages', messageRoutes);
app.use('/conversations', conversationRoutes);
app.use('/favorites', favoriteRoutes);
app.use('/reports', reportRoutes);
app.use('/public', publicRoutes);
app.use('/share', shareRoutes);
app.use('/telegram', telegramRoutes);
app.use('/media', mediaRoutes);
app.use('/verifications', verificationRoutes);
app.use('/flags', flagRoutes);
app.use('/projects', projectRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
