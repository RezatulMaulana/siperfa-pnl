
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = prisma;

export async function connectPrismaWithRetry(
  maxAttempts = 3
): Promise<void> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await prisma.$connect();
      console.log(`[PRISMA] Connection successful on attempt ${attempt}`);
      return;
    } catch (error) {
      lastError = error;

      console.error(
        `[PRISMA] Connection attempt ${attempt} failed:`,
        error
      );

      if (attempt < maxAttempts) {
        await new Promise((resolve) =>
          setTimeout(resolve, attempt * 1500)
        );
      }
    }
  }

  throw lastError;
}
