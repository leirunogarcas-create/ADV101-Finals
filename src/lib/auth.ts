import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { HttpError } from "@/lib/http";

const cookieName = "habitflow_session";
const issuer = "habitflow";
const sessionLifetime = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: number;
  name: string;
  email: string;
};

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or shorter than 32 characters.");
  }

  return new TextEncoder().encode(secret);
}

export function assertSessionConfig(): void {
  getSecret();
}

export async function createSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({ name: user.name, email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetime}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetime,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  const secret = getSecret();

  try {
    const { payload } = await jwtVerify(token, secret, { issuer });
    const id = Number(payload.sub);

    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }

    return { id, name: payload.name, email: payload.email };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new HttpError("Sign in to continue.", 401);
  return user;
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(cookieName);
}
