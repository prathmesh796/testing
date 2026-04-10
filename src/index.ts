import express from 'express';
import { db } from './db';

export const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.post('/echo', async (req, res) => {
  await db.message.create({
    data: {
      content: req.body.message,
    },
  });

  res.json({ message: req.body.message });
});