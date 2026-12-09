import { NextResponse } from "next/server";

// Unmatched API routes get a JSON 404 instead of Next.js's default HTML 404
// page (which API clients can't parse) — same shape as the old Express
// catch-all `app.use("/api", ...)`.
// Una Response nuova per richiesta: un body già letto non si può ri-servire
// (con un'istanza condivisa dalla 2a richiesta in poi il 404 arrivava vuoto).
const notFound = () =>
  NextResponse.json(
    { error: { message: "Not Found", status: 404, code: "NOT_FOUND" } },
    { status: 404 },
  );

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const DELETE = notFound;
export const PATCH = notFound;
export const HEAD = notFound;
export const OPTIONS = notFound;
