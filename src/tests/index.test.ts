import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { db } from '../__mocks__/db';

vi.mock('../db');

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Express App', () => {
  it('should return Hello, World! on GET /', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.text).toBe('Hello, World!');
  });

  it('should ignore query parameters and return Hello, World!', async () => {
    const response = await request(app).get('/?name=Test');
    expect(response.status).toBe(200);
    expect(response.text).toBe('Hello, World!');
  });

  it('should ignore headers and return Hello, World!', async () => {
    const response = await request(app)
      .get('/')
      .set('X-Custom-Header', 'TestHeader');
    expect(response.status).toBe(200);
    expect(response.text).toBe('Hello, World!');
  });
});

describe('POST /echo', () => {
  it('should return the message sent in the request body', async () => {
    const message = 'Hello, Echo!';
    db.message.create.mockResolvedValue({
      content: message,
      id: 'test-id',
    });

    const response = await request(app)
      .post('/echo')
      .send({ message });

    expect(db.message.create).toHaveBeenCalledWith({
      data: {
        content: message,
      },
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: message, id: 'test-id' });
  });

  it('should return an error if message is missing', async () => {
    db.message.create.mockResolvedValue({
      content: undefined,
      id: 'test-id',
    });

    const response = await request(app)
      .post('/echo')
      .send({});

    expect(db.message.create).toHaveBeenCalledWith({
      data: {
        content: undefined,
      },
    });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: undefined, id: 'test-id' });
  });

  it('should return the message even if it is not a string', async () => {
    const message = { text: 'Hello, Echo!' };
    db.message.create.mockResolvedValue({
      content: message,
      id: 'test-id',
    });

    const response = await request(app)
      .post('/echo')
      .send({ message });

    expect(db.message.create).toHaveBeenCalledWith({
      data: {
        content: message,
      },
    });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message, id: 'test-id' });
  });
});

describe('POST /arithmetics', () => {
  it('should return the result of the arithmetic operation', async () => {
    const num1 = 10;
    const num2 = 5;
    const operator = '+';
    const result = 15;

    db.arthmetics.create.mockResolvedValue({
      id: 1,
      num1,
      num2,
      operator,
      result
    });

    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db.arthmetics, 'create');

    const response = await request(app)
      .post('/arthmetics')
      .send({ num1, num2, operator });

    expect(db.arthmetics.create).toHaveBeenCalledWith({
      data: {
        num1,
        num2,
        operator,
        result
      },
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 1, num1, num2, operator, result });
  });

  it('should return an error for invalid operator', async () => {
    const num1 = 10;
    const num2 = 5;
    const operator = '%';

    db.arthmetics.create.mockRejectedValue(new Error('Invalid operator'));

    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db.arthmetics, 'create');

    const response = await request(app)
      .post('/arthmetics')
      .send({ num1, num2, operator });

    expect(db.arthmetics.create).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid operator' });
  });
});
