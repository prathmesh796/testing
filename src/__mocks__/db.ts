import type { PrismaClient } from "@prisma/client";
import { mockDeep } from "vitest-mock-extended";

const db = mockDeep<PrismaClient>();
export { db };