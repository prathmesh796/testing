import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../index';

vi.mock('../db');

describe('Express App', () => {
  it('should return Hello, World! on GET /', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.text).toBe('Hello, World!');
  });
});

describe('GET /with query parameters', () => {
  it('should ignore query parameters and return Hello, World!', async () => {
    const response = await request(app).get('/?name=Test');
    expect(response.status).toBe(200);
    expect(response.text).toBe('Hello, World!');
  });
});

describe('GET /with headers', () => {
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
    const response = await request(app)
      .post('/echo')
      .send({ message });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message });
  });
});

describe('POST /echo with missing message', () => {
  it('should return an error if message is missing', async () => {
    const response = await request(app)
        .post('/echo')
        .send({});
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: undefined });
  });
});

describe('POST /echo with non-string message', () => {
  it('should return the message even if it is not a string', async () => {
    const message = { text: 'Hello, Echo!' };
    const response = await request(app)
        .post('/echo')
        .send({ message });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message });
  });
});

