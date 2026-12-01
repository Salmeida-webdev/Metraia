import { SESSION_COOKIE, database, digest, ensureAuthTables, json, sameOrigin, secureCookie } from "../shared";

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Origem não permitida." }, 403, { "Set-Cookie": secureCookie("", 0, new URL(request.url).protocol === "https:") });
    const token = request.headers.get("Cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1);
    if (token && token.length <= 256) {
      const db = database();
      await ensureAuthTables(db);
      await db.prepare("DELETE FROM demo_sessions WHERE token_hash=?").bind(await digest(token)).run();
    }
    return json({ ok: true }, 200, { "Set-Cookie": secureCookie("", 0, new URL(request.url).protocol === "https:") });
  } catch {
    return json({ error: "Não foi possível encerrar a sessão." }, 500, { "Set-Cookie": secureCookie("", 0, new URL(request.url).protocol === "https:") });
  }
}
