import { compare } from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { assertSessionConfig, createSession } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { apiError, HttpError, readJson } from "@/lib/http";

type UserRow = RowDataPacket & {
  id: number;
  name: string;
  email: string;
  password_hash: string;
};

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      throw new HttpError("Enter your email and password.", 400);
    }

    assertSessionConfig();
    const [users] = await getPool().execute<UserRow[]>(
      "SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1",
      [email],
    );
    const user = users[0];

    if (!user || !(await compare(password, user.password_hash))) {
      throw new HttpError("Email or password is incorrect.", 401);
    }

    const sessionUser = { id: user.id, name: user.name, email: user.email };
    await createSession(sessionUser);
    return Response.json({ user: sessionUser });
  } catch (error) {
    return apiError(error);
  }
}
