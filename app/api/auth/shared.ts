import { database as remoteDatabase, type D1 } from "./database";

export const SESSION_COOKIE = "metraia_session";
export const SESSION_LIFETIME_SECONDS = 8 * 60 * 60;
export type { D1 };
export type SessionActor = { id: string; name: string; email: string; role: "admin" | "manager" | "collaborator"; initials: string; color: string };

export const database = remoteDatabase;

export async function ensureAuthTables(db: D1) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS demo_sessions (token_hash TEXT PRIMARY KEY, actor_id TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_demo_sessions_expiry ON demo_sessions(expires_at)"),
    db.prepare("CREATE TABLE IF NOT EXISTS demo_login_attempts (ip_hash TEXT NOT NULL, attempted_at TEXT NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_demo_login_attempts_time ON demo_login_attempts(ip_hash, attempted_at)"),
  ]);
}

export async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return base64Url(new Uint8Array(bytes));
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function secureCookie(token: string, maxAge: number, secure = true) {
  return `${SESSION_COOKIE}=${token}; HttpOnly;${secure ? " Secure;" : ""} SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export async function currentSession(request: Request, db: D1): Promise<SessionActor | null> {
  await ensureAuthTables(db);
  const cookie = request.headers.get("Cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const token = cookie?.slice(SESSION_COOKIE.length + 1);
  if (!token || token.length > 256) return null;
  const tokenHash = await digest(token);
  const session = await db.prepare("SELECT actor_id AS actorId FROM demo_sessions WHERE token_hash=? AND expires_at>? LIMIT 1").bind(tokenHash, new Date().toISOString()).first<{ actorId: string }>();
  if (!session) return null;
  return db.prepare("SELECT id,name,email,role,initials,color FROM users WHERE id=? LIMIT 1").bind(session.actorId).first<SessionActor>();
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export const json = (data: unknown, status = 200, headers: HeadersInit = {}) => {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json(data, { status, headers: responseHeaders });
};

