
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { cleanupExpiredSessions } from "@/services/authService";

export async function GET(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      console.error("CRON_SECRET environment variable is missing");

      return NextResponse.json(
        { success: false, message: "Cron configuration is missing" },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");
    const expectedToken = Buffer.from(`Bearer ${cronSecret}`);
    const receivedToken = Buffer.from(authorization ?? "");

    const isAuthorized =
      expectedToken.length === receivedToken.length &&
      timingSafeEqual(expectedToken, receivedToken);

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const deletedCount = await cleanupExpiredSessions();

    return NextResponse.json({
      success: true,
      message: "Expired sessions cleaned up successfully",
      data: { deletedCount },
    });
  } catch (error) {
    console.error("Session cleanup failed:", error);

    return NextResponse.json(
      { success: false, message: "Session cleanup failed" },
      { status: 500 }
    );
  }
}
