type SqlValue = unknown;
type D1Result<T = Record<string, unknown>> = { success: boolean; results: T[]; meta?: Record<string, unknown> };

type PreparedStatement = {
  sql: string;
  params: SqlValue[];
  bind(...values: SqlValue[]): PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(columnName?: string): Promise<T | null>;
  run(): Promise<D1Result>;
};

export type D1 = {
  prepare(sql: string): PreparedStatement;
  batch(statements: PreparedStatement[]): Promise<D1Result[]>;
};

type Operation = "all" | "first" | "run" | "batch";

async function query<T>(operation: Operation, sql?: string, params?: SqlValue[], statements?: PreparedStatement[]): Promise<T> {
  const endpoint = process.env.METRAIA_DB_API_URL;
  const token = process.env.METRAIA_DB_API_TOKEN;
  if (!endpoint || !token) throw new Error("O acesso seguro ao banco ainda não foi configurado.");

  const response = await fetch(`${endpoint.replace(/\/$/, "")}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ operation, sql, params, statements: statements?.map(({ sql: statementSql, params: statementParams }) => ({ sql: statementSql, params: statementParams })) }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error("Não foi possível acessar o banco de dados.");
  return response.json() as Promise<T>;
}

function prepare(sql: string): PreparedStatement {
  const statement: PreparedStatement = {
    sql,
    params: [],
    bind(...values) { statement.params = values; return statement; },
    all<T>() { return query<D1Result<T>>("all", statement.sql, statement.params); },
    first<T>() { return query<T | null>("first", statement.sql, statement.params); },
    run() { return query<D1Result>("run", statement.sql, statement.params); },
  };
  return statement;
}

export function database(): D1 {
  return {
    prepare,
    batch(statements) {
      if (!statements.length) return Promise.resolve([]);
      return query<D1Result[]>("batch", undefined, undefined, statements);
    },
  };
}
