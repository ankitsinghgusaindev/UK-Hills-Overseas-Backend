
import { NextResponse } from "next/server";
import { registerSchema } from "@/validations/auth.validation";
import { validateRequest } from "@/lib/validate";
import { registerUser } from "@/services/authService";
import { successResponse, errorResponse } from "@/lib/api-response";
import { registrationLimiter } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    // Identify client IP address.
    const forwardedFor = request.headers.get("x-forwarded-for");

    const ip =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      (process.env.NODE_ENV !== "production" ? "127.0.0.1" : null);

    if (!ip) {
      return errorResponse("Unable to identify client IP address", 503);
    }

    // Apply registration rate limit.
    const rateLimit = await registrationLimiter.limit(ip);

    if (!rateLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((rateLimit.reset - Date.now()) / 1000)
      );

      return NextResponse.json(
        {
          success: false,
          message: "Too many registration attempts. Please try again later.",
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

    const validation = validateRequest(registerSchema, body);

    if (!validation.success) {
      return errorResponse(
        "Invalid registration data",
        400,
        validation.errors
      );
    }

    // Register user.
    const user = await registerUser(validation.data);

    return successResponse(
      user,
      "Registration successful",
      201
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse("Invalid JSON request body", 400);
    }

    const errorMessage =
      error instanceof Error ? error.message : "";

    const errorCode =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? error.code
        : undefined;

    // Handle duplicate email errors.
    if (
      errorMessage === "User with this email already exists" ||
      errorCode === "P2002"
    ) {
      return errorResponse(
        "An account with this email already exists",
        409
      );
    }

    console.error("Registration failed:", error);

    return errorResponse(
      "Registration failed. Please try again later.",
      500
    );
  }
}
