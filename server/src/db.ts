import { PrismaClient } from "@prisma/client";

// Configure Prisma Client with connection pooling and error handling
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  errorFormat: "pretty",
});

// Handle graceful shutdown
process.on("beforeExit", async () => {
  await prisma.$disconnect();
});

// Test connection on startup
prisma.$connect()
  .then(() => {
    console.log("✅ Database connection established");
  })
  .catch((error) => {
    console.error("❌ Database connection failed:", error.message);
    console.error("\nTroubleshooting steps:");
    console.error("1. Check if DATABASE_URL is set correctly in your .env file");
    console.error("2. Verify your Azure PostgreSQL firewall rules allow your IP address");
    console.error("3. Ensure SSL is enabled in your connection string (add ?sslmode=require)");
    console.error("4. Check if the database server is running and accessible");
    console.error("\nExample DATABASE_URL format for Azure PostgreSQL:");
    console.error('DATABASE_URL="postgresql://username:password@host:5432/database?sslmode=require"');
  });

export default prisma;

