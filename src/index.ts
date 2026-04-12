import express from 'express';
import { db } from './db';

export const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.post('/echo', async (req, res) => {
  const message = await db.message.create({
    data: {
      content: req.body.message,
    },
  });

  res.json({ message: message.content, id: message.id });
});

app.post('/arthmetics', async (req, res) => {
  const { num1, num2, operator } = req.body;
  let result: number;

  switch (operator) {
    case '+':
      result = num1 + num2;
      break;
    case '-':
      result = num1 - num2;
      break;
    case '*':
      result = num1 * num2;
      break;
    case '/':
      result = num1 / num2;
      break;
    default:
      return res.status(400).json({ error: 'Invalid operator' });
  }

  const arthmetic = await db.arthmetics.create({
    data: {
      num1,
      num2,
      operator,
      result,
    },
  });

  res.json({ ...arthmetic });
});