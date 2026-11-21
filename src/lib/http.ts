import { unstable_rethrow } from "next/navigation";

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function readJson(
  request: Request,
): Promise<Record<string, unknown>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new HttpError("Request body must be valid JSON.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError("Request body must be a JSON object.", 400);
  }

  return body as Record<string, unknown>;
}

export function apiError(error: unknown): Response {
  unstable_rethrow(error);

  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : null;
  if (code === "ECONNREFUSED") {
    return Response.json(
      {
        error:
          "Cannot connect to MySQL. Check that the service is running and DATABASE_URL is correct.",
      },
      { status: 503 },
    );
  }
  if (code === "ER_ACCESS_DENIED_ERROR") {
    return Response.json(
      {
        error:
          "MySQL rejected the DATABASE_URL credentials. Check the configured username and password.",
      },
      { status: 503 },
    );
  }
  if (code === "ER_BAD_DB_ERROR") {
    return Response.json(
      { error: "The MySQL database does not exist. Run npm run db:setup." },
      { status: 503 },
    );
  }

  if (
    error instanceof Error &&
    (error.message.startsWith("DATABASE_URL is missing") ||
      error.message.startsWith("SESSION_SECRET is missing"))
  ) {
    return Response.json(
      {
        error:
          "Local database setup is required. In PowerShell, run powershell -ExecutionPolicy Bypass -File .\\scripts\\setup-local.ps1.",
      },
      { status: 503 },
    );
  }

  console.error("HabitFlow API request failed:", error);
  return Response.json(
    { error: "The request could not be completed. Check the server logs." },
    { status: 500 },
  );
}
