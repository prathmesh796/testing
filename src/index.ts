import express from 'express';

export const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.post('/echo', (req, res) => {
  res.json({ message: req.body.message });
});