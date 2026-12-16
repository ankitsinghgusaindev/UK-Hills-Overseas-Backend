
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // 1. Generate a unique ID for this request
  const requestId = crypto.randomUUID();

  // 2. Capture request information
  const method = request.method;
  const pathname = request.nextUrl.pathname;
  const timestamp = new Date().toISOString();

  // 3. Log the incoming request
  console.info(
    JSON.stringify({
      event: "http.request.received",
      requestId,
      method,
      pathname,
      timestamp,
    })
  );

  // 4. Forward request ID to the API route
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // 5. Add request ID to the outgoing response
  response.headers.set("X-Request-ID", requestId);

  // 6. Existing CORS configuration
  const origin = request.headers.get("origin");

  const allowedOrigins = [
    "http://localhost:5173",
    "https://uk-hills-overseas-frontend.vercel.app",
    process.env.FRONTEND_URL,
  ].filter(Boolean);

  if (origin && allowedOrigins.includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");

    response.headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );

    response.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );

    response.headers.set(
      "Access-Control-Expose-Headers",
      "X-Request-ID"
    );

    response.headers.set("Vary", "Origin");
  }

  // 7. Handle CORS preflight requests
  if (method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: response.headers,
    });
  }

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
