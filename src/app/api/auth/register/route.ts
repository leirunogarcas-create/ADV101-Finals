import { hash } from "bcryptjs";
import { assertSessionConfig, createSession } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { apiError, HttpError, readJson } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (name.length < 2 || name.length > 80) {
      throw new HttpError("Name must be between 2 and 80 characters.", 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new HttpError("Enter a valid email address.", 400);
    }
    if (password.length < 8 || password.length > 72) {
      throw new HttpError("Password must be between 8 and 72 characters.", 400);
    }

    assertSessionConfig();
    const [result] = await getPool().execute<import("mysql2").ResultSetHeader>(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, await hash(password, 12)],
    );
    const user = { id: result.insertId, name, email };
    await createSession(user);

    return Response.json({ user }, { status: 201 });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ER_DUP_ENTRY"
    ) {
      return Response.json(
        { error: "An account with that email already exists." },
        { status: 409 },
      );
    }

    return apiError(error);
  }
}
