import { getSession } from "@/lib/auth";
import { apiError } from "@/lib/http";

export async function GET() {
  try {
    return Response.json({ user: await getSession() });
  } catch (error) {
    return apiError(error);
  }
}
