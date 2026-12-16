
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return Response.json(
      {
        success: true,
        status: "ready",
        checks: {
          database: "connected",
        },
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Database readiness check failed:", error);

    return Response.json(
      {
        success: false,
        status: "unavailable",
        checks: {
          database: "disconnected",
        },
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
