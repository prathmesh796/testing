# Testing in a Node.js App — Jest & Vitest

This repository demonstrates how to write tests for a Node.js/TypeScript Express application using two popular testing frameworks: **Jest** (on the `main` branch) and **Vitest** (on the `vitest` branch).

---

## Table of Contents

- [Project Structure](#project-structure)
- [Jest (main branch)](#jest-main-branch)
  - [Setup](#jest-setup)
  - [Running Tests](#running-jest-tests)
  - [How Tests Work](#how-jest-tests-work)
- [Vitest (vitest branch)](#vitest-vitest-branch)
  - [Setup](#vitest-setup)
  - [Running Tests](#running-vitest-tests)
  - [How Tests Work](#how-vitest-tests-work)
  - [Mocking with Vitest](#mocking-with-vitest)
  - [Deep Mocking with `vitest-mock-extended`](#deep-mocking-with-vitest-mock-extended)
- [Key Differences: Jest vs Vitest](#key-differences-jest-vs-vitest)

---

## Project Structure

```
.
├── src/
│   ├── bin.ts            # Entry point — starts the Express server
│   ├── index.ts          # Express app definition (routes)
│   ├── db.ts             # Database client (Prisma) — vitest branch only
│   ├── __mocks__/
│   │   └── db.ts         # Deep mock of the Prisma client — vitest branch only
│   └── tests/
│       └── index.test.ts # Test suite
├── jest.config.js        # Jest configuration — main branch
├── package.json
└── tsconfig.json
```

---

## Jest (main branch)

### Jest Setup

Dependencies used:

| Package | Purpose |
|---|---|
| `jest` | Test runner |
| `ts-jest` | TypeScript transformer for Jest |
| `@jest/globals` | Type-safe `describe`, `it`, `expect` imports |
| `supertest` | HTTP assertions against the Express app |

**`jest.config.js`**

```js
const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

module.exports = {
  testEnvironment: "node",
  transform: {
    ...tsJestTransformCfg,
  },
};
```

`ts-jest` compiles TypeScript on the fly so Jest can run `.ts` test files without a separate build step.

### Running Jest Tests

```bash
npm test
# or
npx jest
```

### How Jest Tests Work

Tests live in `src/tests/index.test.ts`. The app (`src/index.ts`) exports the Express `app` object without calling `listen`, so Supertest can spin up an ephemeral HTTP server for each request:

```ts
import { describe, it, expect } from '@jest/globals';
import request from 'supertest';
import { app } from '../index';

describe('Express App', () => {
  it('should return Hello, World! on GET /', async () => {
    const response = await request(app).get('/');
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
```

Each `describe` block groups related tests; each `it` block is a single assertion.

---

## Vitest (vitest branch)

### Vitest Setup

The `vitest` branch extends the app with a **Prisma** database layer and demonstrates how to mock that dependency cleanly.

Dependencies used:

| Package | Purpose |
|---|---|
| `vitest` | Test runner (Vite-native, ESM-friendly) |
| `vitest-mock-extended` | Deep mock helpers for TypeScript types |
| `supertest` | HTTP assertions against the Express app |
| `prisma` | ORM used by the app under test |

### Running Vitest Tests

```bash
npm test
# or
npx vitest
```

### How Vitest Tests Work

The test file structure mirrors the Jest version, but imports come from `vitest` instead of `@jest/globals`:

```ts
import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../index';

vi.mock('../db'); // replace the real db module with the mock
```

The `vi` object is Vitest's equivalent of Jest's `jest` — it provides spies, mocks, timers, and module replacement utilities.

---

### Mocking with Vitest

**Why mock?**

The `POST /echo` route in the `vitest` branch persists messages to a PostgreSQL database via Prisma:

```ts
// src/index.ts
app.post('/echo', async (req, res) => {
  await db.message.create({
    data: { content: req.body.message },
  });
  res.json({ message: req.body.message });
});
```

Running tests against a real database is slow, brittle, and requires infrastructure. Instead, the database client is replaced with a mock so tests remain fast and isolated.

**`vi.mock('../db')`**

Calling `vi.mock('../db')` at the top of the test file tells Vitest to intercept every `import`/`require` of `../db` within the test module (and the modules it loads) and replace it with the file found at `src/__mocks__/db.ts` — Vitest's **automatic manual mock** convention.

```ts
// src/tests/index.test.ts
vi.mock('../db'); // all imports of '../db' now use src/__mocks__/db.ts
```

---

### Deep Mocking with `vitest-mock-extended`

A *shallow mock* replaces a module with an empty object or simple stubs. A **deep mock** automatically generates stub implementations for every method and nested property on a TypeScript type, so the mock is fully typed and no method call will throw `undefined is not a function`.

**`src/__mocks__/db.ts`** (the manual mock):

```ts
import type { PrismaClient } from "@prisma/client";
import { mockDeep } from "vitest-mock-extended";

const db = mockDeep<PrismaClient>();
export { db };
```

`mockDeep<PrismaClient>()` traverses the entire `PrismaClient` type and creates a deeply nested mock object where every method (e.g., `db.message.create`, `db.user.findMany`, …) is a Vitest spy (`vi.fn()`). This means:

- Calling `db.message.create(...)` in the route handler **does not** hit a real database — it invokes the spy and returns `undefined` by default.
- You can assert how many times a method was called, or configure it to return specific data:

  ```ts
  import { db } from '../__mocks__/db';

  // make the spy return a specific value
  (db.message.create as vi.Mock).mockResolvedValueOnce({ id: 1, content: 'Hello' });

  // assert it was called
  expect(db.message.create).toHaveBeenCalledWith({
    data: { content: 'Hello, Echo!' },
  });
  ```

**How it all fits together:**

```
Test file                      src/__mocks__/db.ts          src/db.ts (real)
─────────────────────────────  ──────────────────────────   ─────────────────
vi.mock('../db')         ──►   mockDeep<PrismaClient>()     (never imported
                                creates typed spy object)     during tests)

request(app).post('/echo') ──► route calls db.message.create()
                                    │
                                    ▼
                               vi.fn() spy — no DB connection,
                               resolves immediately
```

This pattern lets every route that depends on the database be tested in complete isolation, with full TypeScript type-safety on all mock interactions.

---

## Key Differences: Jest vs Vitest

| Feature | Jest (main branch) | Vitest (vitest branch) |
|---|---|---|
| Runner | `jest` | `vitest` |
| TypeScript support | `ts-jest` transformer | Native via Vite/esbuild |
| Global helpers | `@jest/globals` | `vitest` |
| Mock API | `jest.mock()`, `jest.fn()` | `vi.mock()`, `vi.fn()` |
| Deep mocking | `jest-mock-extended` | `vitest-mock-extended` |
| Config file | `jest.config.js` | `vite.config.ts` / inline |
| Speed | Good | Generally faster (esbuild) |
| ESM support | Requires extra config | First-class |
