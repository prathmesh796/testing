let db: any;

try {
  const { PrismaClient } = require("@prisma/client");
  db = new PrismaClient();
} catch (error) {
  console.error("Failed to initialize Prisma client:", error);
  db = null;
}

export { db };