
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      success: true,
      status: "ok",
      service: "uk-hills-overseas-backend",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
