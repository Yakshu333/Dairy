import 'dotenv/config';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import diaryRoutes from './routes/diary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dainik_diary';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mongoState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    database: mongoose.connection.name || null,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', diaryRoutes);

// Serve built React frontend in production (when dist/ exists)
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

async function start() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.log(`Connected to MongoDB database: "${mongoose.connection.name}"`);
    app.listen(PORT, () => {
      console.log(`Dainik Diary API running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('\nFailed to connect to MongoDB.');
    console.error(`URI tried: ${MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);
    console.error(`Error: ${err.message}`);
    console.error('\nFix: Either start local MongoDB service (port 27017) OR paste your MongoDB Atlas URI into .env as MONGODB_URI=...\n');
    process.exit(1);
  }
}

start();
