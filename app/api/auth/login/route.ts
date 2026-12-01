import { demoProfiles } from "../../../demo-profiles";
import { seedDemo } from "../../data/route";
import { database, digest, ensureAuthTables, json, sameOrigin, secureCookie, SESSION_LIFETIME_SECONDS } from "../shared";

function sameString(a: string, b: string) {
  let mismatch = a.length ^ b.length;
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i += 1) mismatch |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return mismatch === 0;
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Origem não permitida." }, 403);
    const passwordHash = process.env.METRAIA_LOGIN_PASSWORD_SHA256;
    if (!passwordHash) return json({ error: "O acesso por perfil ainda não está configurado." }, 503);
    const body = await request.json() as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const profile = demoProfiles.find((item) => item.email === email);
    const db = database();
    await seedDemo(db);
    await ensureAuthTables(db);
    await db.prepare("DELETE FROM demo_login_attempts WHERE attempted_at<?").bind(new Date(Date.now() - 60 * 60_000).toISOString()).run();

    const ip = request.headers.get("x-nf-client-connection-ip") || request.headers.get("CF-Connecting-IP") || "unknown";
    const ipHash = await digest(`metraia-login:${ip}`);
    const failures = await db.prepare("SELECT COUNT(*) AS total FROM demo_login_attempts WHERE ip_hash=? AND attempted_at>? ").bind(ipHash, new Date(Date.now() - 15 * 60_000).toISOString()).first<{ total: number }>();
    if ((failures?.total ?? 0) >= 8) return json({ error: "Não foi possível entrar. Aguarde alguns minutos e tente novamente." }, 429);

    const submittedHash = await digest(password);
    const validPassword = sameString(submittedHash, passwordHash);
    const storedProfile = profile ? await db.prepare("SELECT id,email FROM users WHERE id=? AND email=? LIMIT 1").bind(profile.id, profile.email).first<{ id: string; email: string }>() : null;
    if (!validPassword || !storedProfile) {
      await db.prepare("INSERT INTO demo_login_attempts (ip_hash,attempted_at) VALUES (?,?)").bind(ipHash, new Date().toISOString()).run();
      return json({ error: "Perfil ou senha inválidos. Confira os dados e tente novamente." }, 401);
    }

    await db.prepare("DELETE FROM demo_login_attempts WHERE ip_hash=?").bind(ipHash).run();
    await db.prepare("DELETE FROM demo_sessions WHERE expires_at<=?").bind(new Date().toISOString()).run();
    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(tokenBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_SECONDS * 1000).toISOString();
    await db.prepare("INSERT INTO demo_sessions (token_hash,actor_id,expires_at,created_at) VALUES (?,?,?,?)").bind(await digest(token), storedProfile.id, expiresAt, new Date().toISOString()).run();
    return json({ ok: true }, 200, { "Set-Cookie": secureCookie(token, SESSION_LIFETIME_SECONDS, new URL(request.url).protocol === "https:") });
  } catch {
    return json({ error: "Não foi possível iniciar a sessão. Tente novamente." }, 500);
  }
}
