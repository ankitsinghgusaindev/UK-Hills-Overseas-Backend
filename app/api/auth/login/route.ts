
import { NextResponse } from "next/server";
import { loginSchema } from "@/validations/auth.validation";
import { validateRequest } from "@/lib/validate";
import {
  loginUser,
  createSession,
  InvalidCredentialsError,
} from "@/services/authService";
import { errorResponse } from "@/lib/api-response";
import { loginIpLimiter } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    // Identify the client IP address.
    const forwardedFor = request.headers.get("x-forwarded-for");

    const ip =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      (process.env.NODE_ENV !== "production" ? "127.0.0.1" : null);

    if (!ip) {
      return errorResponse("Unable to identify client IP address", 503);
    }

    // Apply IP-based rate limiting before processing credentials.
    const rateLimit = await loginIpLimiter.limit(ip);

    if (!rateLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((rateLimit.reset - Date.now()) / 1000)
      );

      return NextResponse.json(
        {
          success: false,
          message: "Too many login attempts. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": String(rateLimit.limit),
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(
              Math.ceil(rateLimit.reset / 1000)
            ),
          },
        }
      );
    }

    // Parse and validate request body.
    const body = await request.json();

    const validation = validateRequest(loginSchema, body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid login data",
          errors: validation.errors,
        },
        { status: 400 }
      );
    }

    // Authenticate user.
    const user = await loginUser(validation.data);

    // Create session.
    const session = await createSession(user.id);

    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful",
        data: { user },
      },
      { status: 200 }
    );

    // Set role-specific session cookie.
    const cookieName =
      user.role === "ADMIN" ? "adminSessionId" : "customerSessionId";

    response.cookies.set(cookieName, session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse("Invalid JSON request body", 400);
    }

    if (error instanceof InvalidCredentialsError) {
      return errorResponse("Invalid email or password", 401);
    }

    console.error("Login failed:", error);

    return errorResponse(
      "Login failed. Please try again later.",
      500
    );
  }
}
