import { currentSession, database, json } from "../shared";

export async function GET(request: Request) {
  try {
    const actor = await currentSession(request, database());
    return actor ? json({ actor }) : json({ actor: null }, 401);
  } catch {
    return json({ actor: null }, 503);
  }
}
