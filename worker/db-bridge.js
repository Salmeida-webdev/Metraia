const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/query") return json({ error: "Not found" }, 404);
    const provided = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    if (!env.METRAIA_DB_API_TOKEN || !constantTimeEqual(provided, env.METRAIA_DB_API_TOKEN)) return json({ error: "Unauthorized" }, 401);
    if (!env.DB) return json({ error: "Database unavailable" }, 503);

    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 1_000_000) return json({ error: "Request too large" }, 413);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
    const allowed = new Set(["all", "first", "run", "batch"]);
    if (!allowed.has(body?.operation)) return json({ error: "Invalid operation" }, 400);

    try {
      if (body.operation === "batch") {
        if (!Array.isArray(body.statements) || body.statements.length > 250) return json({ error: "Invalid batch" }, 400);
        const statements = body.statements.map(({ sql, params }) => {
          if (typeof sql !== "string" || sql.length > 100_000 || !Array.isArray(params)) throw new Error("Invalid statement");
          return env.DB.prepare(sql).bind(...params);
        });
        return json(await env.DB.batch(statements));
      }
      if (typeof body.sql !== "string" || body.sql.length > 100_000 || !Array.isArray(body.params)) return json({ error: "Invalid query" }, 400);
      const statement = env.DB.prepare(body.sql).bind(...body.params);
      if (body.operation === "all") return json(await statement.all());
      if (body.operation === "first") return json(await statement.first());
      return json(await statement.run());
    } catch {
      return json({ error: "Database operation failed" }, 500);
    }
  },
};

export default worker;
