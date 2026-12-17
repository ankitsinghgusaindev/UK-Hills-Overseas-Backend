
import { AppError } from "./error";
import { Prisma } from "@/generated/prisma/client";
import { ZodError } from "zod";
import { errorResponse } from "./api-response";

export function handleApiError(error: unknown) {

  // 1. Custom application errors
  if (error instanceof AppError) {
    return errorResponse(
      error.message,
      error.statusCode
    );
  }

  // 2. Request validation errors
  if (error instanceof ZodError) {
    return errorResponse(
      "Invalid request",
      400,
      error.flatten()
    );
  }

  // 3. Prisma database errors
  if (
    error instanceof Prisma.PrismaClientKnownRequestError
  ) {

    switch (error.code) {

      case "P2002":
        return errorResponse(
          "A record with this information already exists",
          409
        );

      case "P2003":
        return errorResponse(
          "Database relationship constraint failed",
          409
        );

      case "P2025":
        return errorResponse(
          "Requested record was not found",
          404
        );
    }
  }

  // 4. Unexpected errors
  console.error("Unhandled API error:", error);

  return errorResponse(
    "Internal server error",
    500
  );
}
