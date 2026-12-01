/* eslint-disable @typescript-eslint/no-explicit-any */
import { demoProfiles } from "../../demo-profiles";
import { currentSession } from "../auth/shared";
import { database, type D1 } from "../auth/shared";

type Role = "admin" | "manager" | "collaborator";
type UserRow = { id: string; name: string; email: string; role: Role; initials: string; color: string };
type TaskRow = { id: string; project_id: string; title: string; description: string; assignee_id: string; creator_id: string; due_date: string; priority: string; status: string; estimate: number; tags: string; created_at: string };

const now = () => new Date().toISOString();
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const day = (offset = 0) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
const isoAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

async function all<T>(db: D1, sql: string, ...values: unknown[]): Promise<T[]> {
  const result = await db.prepare(sql).bind(...values).all<T>();
  return result.results ?? [];
}

async function first<T>(db: D1, sql: string, ...values: unknown[]): Promise<T | null> {
  return db.prepare(sql).bind(...values).first<T>();
}

export async function seedDemo(db: D1) {
  const existing = await first<{ count: number }>(db, "SELECT COUNT(*) AS count FROM users");
  if ((existing?.count ?? 0) > 0) return;

  const users: UserRow[] = [...demoProfiles];
  const workspaces = [
    { id: "ws-estudio", name: "Estúdio Vértice", description: "Marca, conteúdo e experiências." },
    { id: "ws-produto", name: "Produto & Operações", description: "Produtos digitais e operação." },
  ];
  const templateData = [
    { id: "tpl-campanha", name: "Campanha de marca", category: "Marketing", description: "Da definição de mensagem à leitura de resultados.", durationDays: 28, cover: "/covers/campaign.webp", tasks: [
      { title: "Definir objetivo e público", days: 2, priority: "high", estimate: 4, assignee: "u-julia", subtasks: ["Reunir contexto", "Validar objetivo"] },
      { title: "Desenvolver conceito criativo", days: 7, priority: "high", estimate: 8, assignee: "u-maya", depends: 0, subtasks: ["Explorar referências", "Apresentar opções"] },
      { title: "Produzir peças da campanha", days: 15, priority: "medium", estimate: 12, assignee: "u-maya", depends: 1, subtasks: ["Criar formatos principais", "Adaptar peças"] },
      { title: "Publicar e acompanhar resultados", days: 26, priority: "medium", estimate: 6, assignee: "u-ravi", depends: 2, subtasks: ["Agendar publicação", "Revisar indicadores"] },
    ] },
    { id: "tpl-implantacao", name: "Implantação de sistema", category: "Operações", description: "Mapeamento, configuração, validação e entrada em operação.", durationDays: 35, cover: "/covers/implementation.webp", tasks: [
      { title: "Mapear processo atual", days: 4, priority: "high", estimate: 6, assignee: "u-caio", subtasks: ["Entrevistar áreas", "Documentar etapas"] },
      { title: "Configurar ambiente e acessos", days: 12, priority: "high", estimate: 8, assignee: "u-ravi", depends: 0, subtasks: ["Criar estrutura", "Validar permissões"] },
      { title: "Validar fluxo com a equipe", days: 22, priority: "medium", estimate: 8, assignee: "u-livia", depends: 1, subtasks: ["Executar cenário piloto", "Registrar ajustes"] },
      { title: "Entrar em operação", days: 32, priority: "high", estimate: 4, assignee: "u-caio", depends: 2, subtasks: ["Confirmar checklist", "Acompanhar primeira semana"] },
    ] },
    { id: "tpl-lancamento", name: "Lançamento de produto", category: "Produto", description: "Organize a validação, comunicação e liberação de uma novidade.", durationDays: 42, cover: "/covers/launch.webp", tasks: [
      { title: "Fechar proposta de valor", days: 5, priority: "high", estimate: 5, assignee: "u-julia", subtasks: ["Sintetizar diferenciais", "Validar posicionamento"] },
      { title: "Prototipar experiência", days: 14, priority: "high", estimate: 10, assignee: "u-maya", depends: 0, subtasks: ["Mapear fluxo", "Testar com usuários"] },
      { title: "Preparar operação e suporte", days: 27, priority: "medium", estimate: 7, assignee: "u-caio", depends: 1, subtasks: ["Escrever base de ajuda", "Simular atendimento"] },
      { title: "Liberar e medir adoção", days: 39, priority: "medium", estimate: 6, assignee: "u-ravi", depends: 2, subtasks: ["Publicar lançamento", "Revisar adoção inicial"] },
    ] },
  ];

  const projects = [
    { id: "p-aurora", workspaceId: "ws-estudio", name: "Festival Aurora", description: "Uma experiência cultural que conecta música, cidade e novos talentos.", goal: "Entregar o festival com programação, comunicação e operação coordenadas.", ownerId: "u-caio", priority: "high", status: "in_progress", start: day(-12), end: day(18), cover: "/covers/atelier.webp", template: "tpl-campanha" },
    { id: "p-raiz", workspaceId: "ws-produto", name: "Portal Raiz", description: "Nova casa digital para reunir histórias e iniciativas locais.", goal: "Colocar a primeira versão do portal no ar com conteúdo editorial validado.", ownerId: "u-julia", priority: "medium", status: "in_progress", start: day(-6), end: day(24), cover: "/covers/pavilion.webp", template: "tpl-lancamento" },
    { id: "p-sinal", workspaceId: "ws-produto", name: "Aplicativo Sinal", description: "Revisão da experiência de descoberta e reserva pelo celular.", goal: "Reduzir atrito na jornada de reserva e preparar o lançamento da nova versão.", ownerId: "u-caio", priority: "urgent", status: "at_risk", start: day(-21), end: day(8), cover: "/covers/device.webp", template: "tpl-implantacao" },
    { id: "p-nascentes", workspaceId: "ws-estudio", name: "Parque das Nascentes", description: "Plano de comunicação para uma iniciativa de restauração ambiental.", goal: "Engajar parceiros e registrar o avanço das ações de campo.", ownerId: "u-julia", priority: "low", status: "planning", start: day(2), end: day(39), cover: "/covers/forest.webp", template: "tpl-campanha" },
  ];

  const taskSeed = [
    { id: "t-aurora-brief", project: "p-aurora", title: "Fechar conceito e narrativa", desc: "Consolidar o fio condutor do festival e a linguagem da campanha.", assignee: "u-maya", due: day(-3), priority: "high", status: "done", estimate: 6, tags: ["Criação", "Marco"], subtasks: ["Reunir referências", "Validar narrativa com a equipe"] },
    { id: "t-aurora-budget", project: "p-aurora", title: "Confirmar orçamento da estrutura", desc: "Fechar custos de palco, som e área de convivência.", assignee: "u-ravi", due: day(-1), priority: "urgent", status: "doing", estimate: 5, tags: ["Operação", "Atrasada"], subtasks: ["Receber última cotação", "Conferir itens inclusos", "Enviar para aprovação"] },
    { id: "t-aurora-vendors", project: "p-aurora", title: "Aprovar fornecedores principais", desc: "A validação do orçamento é necessária antes da contratação.", assignee: "u-caio", due: day(1), priority: "high", status: "planned", estimate: 4, tags: ["Dependência"], depends: ["t-aurora-budget"], subtasks: ["Revisar propostas", "Escolher fornecedores"] },
    { id: "t-aurora-content", project: "p-aurora", title: "Organizar grade de conteúdo", desc: "Planejar anúncios, agenda e cobertura do evento.", assignee: "u-julia", due: day(4), priority: "medium", status: "review", estimate: 7, tags: ["Conteúdo"], subtasks: ["Mapear canais", "Fechar calendário editorial"] },
    { id: "t-aurora-run", project: "p-aurora", title: "Desenhar operação do dia", desc: "Coordenar chegada, circulação e pontos de apoio.", assignee: "u-livia", due: day(11), priority: "medium", status: "planned", estimate: 6, tags: ["Operação"], depends: ["t-aurora-vendors"], subtasks: ["Mapear circulação", "Definir equipe de apoio"] },
    { id: "t-raiz-scope", project: "p-raiz", title: "Aprovar escopo editorial", desc: "Alinhar as linhas de conteúdo e a primeira rodada de publicação.", assignee: "u-julia", due: day(-4), priority: "medium", status: "done", estimate: 3, tags: ["Editorial", "Marco"], subtasks: ["Reunir pautas", "Validar com a equipe"] },
    { id: "t-raiz-map", project: "p-raiz", title: "Mapear conteúdo e navegação", desc: "Organizar as áreas principais e a lógica de descoberta.", assignee: "u-julia", due: day(-1), priority: "high", status: "doing", estimate: 8, tags: ["Produto", "Atrasada"], subtasks: ["Catalogar conteúdos", "Validar arquitetura"] },
    { id: "t-raiz-home", project: "p-raiz", title: "Prototipar página inicial", desc: "Explorar uma home editorial com foco nas iniciativas em destaque.", assignee: "u-maya", due: day(5), priority: "high", status: "planned", estimate: 10, tags: ["Design"], depends: ["t-raiz-map"], subtasks: ["Rascunhar hierarquia", "Preparar protótipo navegável"] },
    { id: "t-raiz-content", project: "p-raiz", title: "Selecionar histórias de abertura", desc: "Convidar projetos locais para a primeira leva de conteúdo.", assignee: "u-livia", due: day(9), priority: "medium", status: "triage", estimate: 5, tags: ["Editorial"], subtasks: ["Convidar iniciativas", "Coletar materiais"] },
    { id: "t-sinal-research", project: "p-sinal", title: "Consolidar achados de pesquisa", desc: "Sintetizar os pontos de atrito observados nos testes.", assignee: "u-maya", due: day(-7), priority: "urgent", status: "doing", estimate: 6, tags: ["Pesquisa", "Atrasada"], subtasks: ["Rever gravações", "Agrupar padrões", "Apresentar achados"] },
    { id: "t-sinal-flow", project: "p-sinal", title: "Revisar fluxo de reserva", desc: "Simplificar a seleção de horário e a confirmação.", assignee: "u-caio", due: day(2), priority: "urgent", status: "planned", estimate: 8, tags: ["Experiência"], depends: ["t-sinal-research"], subtasks: ["Mapear pontos de saída", "Propor novo fluxo"] },
    { id: "t-sinal-test", project: "p-sinal", title: "Validar protótipo com usuários", desc: "Executar uma rodada curta de validação antes do desenvolvimento.", assignee: "u-ravi", due: day(7), priority: "high", status: "triage", estimate: 5, tags: ["Validação"], depends: ["t-sinal-flow"], subtasks: ["Preparar roteiro", "Convidar participantes"] },
    { id: "t-nasc-pilot", project: "p-nascentes", title: "Definir roteiro de campo", desc: "Planejar a primeira visita e o registro de pontos de restauração.", assignee: "u-livia", due: day(13), priority: "low", status: "triage", estimate: 4, tags: ["Campo"], subtasks: ["Escolher área piloto", "Preparar materiais"] },
  ];

  const statements = [
    ...users.map((u) => db.prepare("INSERT INTO users (id,name,email,role,initials,color) VALUES (?,?,?,?,?,?)").bind(u.id, u.name, u.email, u.role, u.initials, u.color)),
    ...workspaces.map((w) => db.prepare("INSERT INTO workspaces (id,name,description) VALUES (?,?,?)").bind(w.id, w.name, w.description)),
    ...workspaces.flatMap((w) => users.map((u) => db.prepare("INSERT INTO workspace_members (id,workspace_id,user_id,role) VALUES (?,?,?,?)").bind(id("wm"), w.id, u.id, u.role))),
    ...templateData.map((t) => db.prepare("INSERT INTO templates (id,name,category,description,duration_days,tasks_json,cover) VALUES (?,?,?,?,?,?,?)").bind(t.id, t.name, t.category, t.description, t.durationDays, JSON.stringify(t.tasks), t.cover)),
    ...projects.map((p) => db.prepare("INSERT INTO projects (id,workspace_id,name,description,goal,owner_id,priority,status,start_date,end_date,cover,template_id,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(p.id, p.workspaceId, p.name, p.description, p.goal, p.ownerId, p.priority, p.status, p.start, p.end, p.cover, p.template, isoAgo(1800))),
    ...taskSeed.map((t) => db.prepare("INSERT INTO tasks (id,project_id,title,description,assignee_id,creator_id,due_date,priority,status,estimate,tags,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(t.id, t.project, t.title, t.desc, t.assignee, "u-caio", t.due, t.priority, t.status, t.estimate, JSON.stringify(t.tags), isoAgo(1200))),
    ...taskSeed.flatMap((t) => (t.subtasks ?? []).map((title, index) => db.prepare("INSERT INTO subtasks (id,task_id,title,done,position) VALUES (?,?,?,?,?)").bind(id("sub"), t.id, title, t.status === "done" ? 1 : 0, index))),
    ...taskSeed.flatMap((t) => (t.depends ?? []).map((dependsOnId) => db.prepare("INSERT INTO task_dependencies (id,task_id,depends_on_id) VALUES (?,?,?)").bind(id("dep"), t.id, dependsOnId))),
  ];
  await db.batch(statements);

  await db.batch([
    db.prepare("INSERT INTO comments (id,task_id,author_id,body,created_at) VALUES (?,?,?,?,?)").bind(id("com"), "t-aurora-budget", "u-ravi", "A segunda cotação chegou. Estou conferindo a estrutura de custos antes de enviar.", isoAgo(65)),
    db.prepare("INSERT INTO comments (id,task_id,author_id,body,created_at) VALUES (?,?,?,?,?)").bind(id("com"), "t-aurora-vendors", "u-caio", "Assim que o orçamento for validado, retomo a escolha dos parceiros.", isoAgo(32)),
    db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), "p-aurora", "t-aurora-budget", "u-ravi", "status", "moveu Confirmar orçamento da estrutura para Em andamento", isoAgo(90)),
    db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), "p-sinal", "t-sinal-research", "u-julia", "deadline", "revisou o prazo de Consolidar achados de pesquisa", isoAgo(220)),
    db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), "p-raiz", null, "u-julia", "project", "abriu o projeto Portal Raiz", isoAgo(420)),
    db.prepare("INSERT INTO notifications (id,user_id,task_id,project_id,kind,title,body,read_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id("not"), "u-caio", "t-aurora-vendors", "p-aurora", "blocked", "Uma tarefa depende de você", "Aprovar fornecedores aguarda o orçamento da estrutura.", null, isoAgo(15)),
    db.prepare("INSERT INTO notifications (id,user_id,task_id,project_id,kind,title,body,read_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id("not"), "u-maya", "t-sinal-research", "p-sinal", "overdue", "Prazo vencido", "Consolidar achados de pesquisa está atrasada.", null, isoAgo(40)),
    db.prepare("INSERT INTO notifications (id,user_id,task_id,project_id,kind,title,body,read_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id("not"), "u-ravi", "t-aurora-budget", "p-aurora", "assignment", "Tarefa atribuída", "Você está responsável pelo orçamento da estrutura.", isoAgo(5), isoAgo(800)),
  ]);
}

async function loadData(db: D1, actorId: string) {
  const users = await all<UserRow>(db, "SELECT id,name,email,role,initials,color FROM users ORDER BY name");
  const actor = users.find((user) => user.id === actorId) ?? users[0];
  const [workspaces, members, projectRows, taskRows, depRows, subtaskRows, commentRows, activityRows, templates, notifications] = await Promise.all([
    all(db, "SELECT * FROM workspaces ORDER BY name"),
    all(db, "SELECT workspace_id AS workspaceId,user_id AS userId,role FROM workspace_members"),
    all(db, "SELECT p.*,u.name AS owner_name,u.initials AS owner_initials,u.color AS owner_color,w.name AS workspace_name FROM projects p JOIN users u ON u.id=p.owner_id JOIN workspaces w ON w.id=p.workspace_id ORDER BY p.end_date"),
    all(db, "SELECT t.*,u.name AS assignee_name,u.initials AS assignee_initials,u.color AS assignee_color,p.name AS project_name FROM tasks t JOIN users u ON u.id=t.assignee_id JOIN projects p ON p.id=t.project_id ORDER BY t.due_date"),
    all(db, "SELECT task_id AS taskId,depends_on_id AS dependsOnId FROM task_dependencies"),
    all(db, "SELECT id,task_id AS taskId,title,done,position FROM subtasks ORDER BY position"),
    all(db, "SELECT c.id,c.task_id AS taskId,c.author_id AS authorId,c.body,c.created_at AS createdAt,u.name AS authorName,u.initials AS authorInitials,u.color AS authorColor FROM comments c JOIN users u ON u.id=c.author_id ORDER BY c.created_at DESC"),
    all(db, "SELECT a.id,a.project_id AS projectId,a.task_id AS taskId,a.actor_id AS actorId,a.kind,a.message,a.created_at AS createdAt,u.name AS actorName,u.initials AS actorInitials,u.color AS actorColor FROM activities a JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 30"),
    all(db, "SELECT * FROM templates ORDER BY category,name"),
    all(db, "SELECT n.id,n.user_id AS userId,n.task_id AS taskId,n.project_id AS projectId,n.kind,n.title,n.body,n.read_at AS readAt,n.created_at AS createdAt,p.name AS projectName FROM notifications n LEFT JOIN projects p ON p.id=n.project_id WHERE n.user_id=? ORDER BY n.created_at DESC LIMIT 30", actor?.id ?? actorId),
  ]);
  const dependencies = depRows as { taskId: string; dependsOnId: string }[];
  const subtasks = subtaskRows as { id: string; taskId: string; title: string; done: number; position: number }[];
  const comments = commentRows as unknown[];
  const tasks = (taskRows as (TaskRow & { assignee_name: string; assignee_initials: string; assignee_color: string; project_name: string })[]).map((task) => ({
    id: task.id,
    projectId: task.project_id,
    projectName: task.project_name,
    title: task.title,
    description: task.description,
    assigneeId: task.assignee_id,
    assigneeName: task.assignee_name,
    assigneeInitials: task.assignee_initials,
    assigneeColor: task.assignee_color,
    creatorId: task.creator_id,
    dueDate: task.due_date,
    priority: task.priority,
    status: task.status,
    estimate: task.estimate,
    tags: JSON.parse(task.tags || "[]"),
    createdAt: task.created_at,
    dependencies: dependencies.filter((dep) => dep.taskId === task.id).map((dep) => dep.dependsOnId),
    blockedBy: dependencies.filter((dep) => dep.taskId === task.id).map((dep) => dep.dependsOnId),
    subtasks: subtasks.filter((subtask) => subtask.taskId === task.id).map((subtask) => ({ ...subtask, done: Boolean(subtask.done) })),
    comments: (comments as { taskId: string }[]).filter((comment) => comment.taskId === task.id),
  }));
  const normalizedProjects = (projectRows as { id: string; workspace_id: string; name: string; description: string; goal: string; owner_id: string; owner_name: string; owner_initials: string; owner_color: string; priority: string; status: string; start_date: string; end_date: string; cover: string; template_id: string | null; created_at: string; workspace_name: string }[]).map((project) => {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);
    const complete = projectTasks.filter((task) => task.status === "done").length;
    return { id: project.id, workspaceId: project.workspace_id, workspaceName: project.workspace_name, name: project.name, description: project.description, goal: project.goal, ownerId: project.owner_id, ownerName: project.owner_name, ownerInitials: project.owner_initials, ownerColor: project.owner_color, priority: project.priority, status: project.status, startDate: project.start_date, endDate: project.end_date, cover: project.cover, templateId: project.template_id, createdAt: project.created_at, taskCount: projectTasks.length, progress: projectTasks.length ? Math.round((complete / projectTasks.length) * 100) : 0, memberIds: (members as { workspaceId: string; userId: string }[]).filter((member) => member.workspaceId === project.workspace_id).map((member) => member.userId) };
  });
  return { actor, users, workspaces, members, projects: normalizedProjects, tasks, templates: (templates as { tasks_json: string }[]).map((template: any) => ({ ...template, tasks: JSON.parse(template.tasks_json || "[]") })), activities: activityRows, notifications };
}

async function requireActor(db: D1, actorId: string) {
  const actor = await first<UserRow>(db, "SELECT id,name,email,role,initials,color FROM users WHERE id=?", actorId);
  if (!actor) throw new Error("Perfil de demonstração não encontrado.");
  return actor;
}

function canManage(actor: UserRow) {
  return actor.role === "admin" || actor.role === "manager";
}

async function log(db: D1, projectId: string, taskId: string | null, actorId: string, kind: string, message: string) {
  await db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), projectId, taskId, actorId, kind, message, now()).run();
}

async function notify(db: D1, userId: string, taskId: string | null, projectId: string | null, kind: string, title: string, body: string) {
  await db.prepare("INSERT INTO notifications (id,user_id,task_id,project_id,kind,title,body,read_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id("not"), userId, taskId, projectId, kind, title, body, null, now()).run();
}

async function refreshOverdueNotifications(db: D1) {
  const lateTasks = await all<{ id: string; project_id: string; assignee_id: string; title: string; due_date: string; status: string }>(db, "SELECT id,project_id,assignee_id,title,due_date,status FROM tasks WHERE due_date < ? AND status != 'done'", day());
  for (const task of lateTasks) {
    const existing = await first<{ id: string }>(db, "SELECT id FROM notifications WHERE user_id=? AND task_id=? AND kind='overdue' LIMIT 1", task.assignee_id, task.id);
    if (!existing) await notify(db, task.assignee_id, task.id, task.project_id, "overdue", "Prazo vencido", `${task.title} venceu em ${task.due_date}. Revise o próximo passo.`);
  }
}

export async function GET(request: Request) {
  try {
    const db = database();
    await seedDemo(db);
    await refreshOverdueNotifications(db);
    const session = await currentSession(request, db);
    if (!session) return json({ error: "Entre com um perfil para acessar o espaço de trabalho." }, 401);
    return json(await loadData(db, session.id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Não foi possível carregar os dados." }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("Origin");
    if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Origem não permitida." }, 403);
    const db = database();
    const session = await currentSession(request, db);
    if (!session) return json({ error: "Sua sessão expirou. Entre novamente com seu perfil." }, 401);
    const body = await request.json() as { actorId?: string; action?: string; payload?: any };
    const actor = await requireActor(db, session.id);
    const payload = body.payload ?? {};
    const action = body.action;
    if (!action) return json({ error: "Ação ausente." }, 400);

    if (action === "create-project") {
      if (!canManage(actor)) return json({ error: "Apenas administradores e gestores podem criar projetos." }, 403);
      const project = payload.project;
      if (!project?.name?.trim() || !project.workspaceId || !project.endDate) return json({ error: "Informe nome, espaço de trabalho e prazo final." }, 400);
      if (project.endDate < project.startDate) return json({ error: "A data final deve ser posterior à inicial." }, 400);
      const workspaceExists = await first<{ id: string }>(db, "SELECT id FROM workspaces WHERE id=?", project.workspaceId);
      const ownerExists = await first<{ id: string }>(db, "SELECT id FROM users WHERE id=?", project.ownerId || actor.id);
      if (!workspaceExists || !ownerExists) return json({ error: "O espaço de trabalho ou responsável selecionado não existe." }, 400);
      const validAssigneeIds = new Set((await all<{ id: string }>(db, "SELECT id FROM users")).map((user) => user.id));
      if ((payload.tasks || []).some((task: any) => !validAssigneeIds.has(task.assigneeId))) return json({ error: "Uma das pessoas sugeridas não está disponível." }, 400);
      const projectId = id("p");
      const createdAt = now();
      const templateId = project.templateId || null;
      const suggestedTasks = Array.isArray(payload.tasks) ? payload.tasks : [];
      const taskIds = suggestedTasks.map(() => id("t"));
      const inserts = [db.prepare("INSERT INTO projects (id,workspace_id,name,description,goal,owner_id,priority,status,start_date,end_date,cover,template_id,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(projectId, project.workspaceId, project.name.trim(), project.description || "", project.goal || "", project.ownerId || actor.id, project.priority || "medium", "planning", project.startDate, project.endDate, project.cover || "/covers/atelier.webp", templateId, createdAt)];
      const memberIds = [...new Set([...(payload.memberIds || []), project.ownerId || actor.id, ...suggestedTasks.map((task: any) => task.assigneeId).filter(Boolean)])];
      for (const memberId of memberIds) inserts.push(db.prepare("INSERT OR IGNORE INTO workspace_members (id,workspace_id,user_id,role) SELECT ?,?,?,role FROM users WHERE id=?").bind(id("wm"), project.workspaceId, memberId, memberId));
      for (let index = 0; index < suggestedTasks.length; index += 1) {
        const task = suggestedTasks[index];
        const taskId = taskIds[index];
        inserts.push(db.prepare("INSERT INTO tasks (id,project_id,title,description,assignee_id,creator_id,due_date,priority,status,estimate,tags,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(taskId, projectId, task.title, task.description || "", task.assigneeId || project.ownerId || actor.id, actor.id, task.dueDate || project.endDate, task.priority || "medium", task.status || "triage", Number(task.estimate) || 0, JSON.stringify(task.tags || []), createdAt));
        for (let subIndex = 0; subIndex < (task.subtasks || []).length; subIndex += 1) inserts.push(db.prepare("INSERT INTO subtasks (id,task_id,title,done,position) VALUES (?,?,?,?,?)").bind(id("sub"), taskId, task.subtasks[subIndex], 0, subIndex));
        for (const depIndex of task.dependsOn ?? []) if (taskIds[depIndex]) inserts.push(db.prepare("INSERT INTO task_dependencies (id,task_id,depends_on_id) VALUES (?,?,?)").bind(id("dep"), taskId, taskIds[depIndex]));
      }
      inserts.push(db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), projectId, null, actor.id, "project", `criou o projeto ${project.name.trim()}`, createdAt));
      for (const task of suggestedTasks) if (task.assigneeId && task.assigneeId !== actor.id) inserts.push(db.prepare("INSERT INTO notifications (id,user_id,task_id,project_id,kind,title,body,read_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id("not"), task.assigneeId, null, projectId, "assignment", "Projeto e tarefas atribuídos", `${project.name.trim()} entrou no espaço de trabalho.`, null, createdAt));
      await db.batch(inserts);
      return json({ ok: true, projectId });
    }

    if (action === "create-task") {
      if (!canManage(actor)) return json({ error: "Seu perfil não pode criar tarefas." }, 403);
      const task = payload.task;
      const project = await first<{ id: string }>(db, "SELECT id FROM projects WHERE id=?", task?.projectId);
      if (!project || !task?.title?.trim() || !task.assigneeId || !task.dueDate) return json({ error: "Confira projeto, título, responsável e prazo." }, 400);
      const assignee = await first<{ id: string }>(db, "SELECT id FROM users WHERE id=?", task.assigneeId);
      if (!assignee || !["urgent", "high", "medium", "low"].includes(task.priority || "medium")) return json({ error: "Responsável ou prioridade inválidos." }, 400);
      const taskId = id("t");
      const createdAt = now();
      await db.prepare("INSERT INTO tasks (id,project_id,title,description,assignee_id,creator_id,due_date,priority,status,estimate,tags,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(taskId, task.projectId, task.title.trim(), task.description || "", task.assigneeId, actor.id, task.dueDate, task.priority || "medium", task.status || "triage", Number(task.estimate) || 0, JSON.stringify(task.tags || []), createdAt).run();
      await log(db, task.projectId, taskId, actor.id, "task", `criou a tarefa ${task.title.trim()}`);
      await notify(db, task.assigneeId, taskId, task.projectId, "assignment", "Nova tarefa atribuída", task.title.trim());
      return json({ ok: true, taskId });
    }

    if (action === "update-task") {
      const taskId = payload.taskId as string;
      const task = await first<TaskRow>(db, "SELECT * FROM tasks WHERE id=?", taskId);
      if (!task) return json({ error: "Tarefa não encontrada." }, 404);
      if (!canManage(actor) && task.assignee_id !== actor.id) return json({ error: "Colaboradores só atualizam tarefas atribuídas ao próprio perfil." }, 403);
      const changes: string[] = [];
      const updates: string[] = [];
      const values: unknown[] = [];
      if (payload.status && payload.status !== task.status) {
        if (!["triage", "planned", "doing", "review", "done"].includes(payload.status)) return json({ error: "Etapa inválida." }, 400);
        if (!canManage(actor) && payload.status === "done" && task.status === "done") return json({ error: "Tarefa já concluída." }, 400);
        const openDependency = await first<{ count: number }>(db, "SELECT COUNT(*) AS count FROM task_dependencies d JOIN tasks dep ON dep.id=d.depends_on_id WHERE d.task_id=? AND dep.status!='done'", taskId);
        if (payload.status === "done" && (openDependency?.count ?? 0) > 0) return json({ error: "Esta tarefa está bloqueada por uma dependência em aberto." }, 409);
        updates.push("status=?"); values.push(payload.status); changes.push(`moveu ${task.title} de ${task.status} para ${payload.status}`);
      }
      if (canManage(actor) && payload.dueDate && payload.dueDate !== task.due_date) { updates.push("due_date=?"); values.push(payload.dueDate); changes.push(`alterou o prazo de ${task.title} para ${payload.dueDate}`); }
      if (canManage(actor) && payload.assigneeId && payload.assigneeId !== task.assignee_id) { updates.push("assignee_id=?"); values.push(payload.assigneeId); changes.push(`alterou a pessoa responsável por ${task.title}`); }
      if (canManage(actor) && payload.priority && payload.priority !== task.priority) { updates.push("priority=?"); values.push(payload.priority); changes.push(`ajustou a prioridade de ${task.title}`); }
      if (canManage(actor) && payload.estimate !== undefined && Number(payload.estimate) !== task.estimate) { updates.push("estimate=?"); values.push(Number(payload.estimate) || 0); changes.push(`atualizou a estimativa de ${task.title}`); }
      if (!updates.length) return json({ ok: true });
      values.push(taskId);
      await db.prepare(`UPDATE tasks SET ${updates.join(",")} WHERE id=?`).bind(...values).run();
      await db.batch(changes.map((message, index) => db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), task.project_id, taskId, actor.id, index === 0 && payload.status ? "status" : "change", message, now())));
      if (payload.assigneeId && payload.assigneeId !== task.assignee_id) await notify(db, payload.assigneeId, taskId, task.project_id, "assignment", "Tarefa atribuída a você", task.title);
      if (payload.dueDate && payload.dueDate !== task.due_date) await notify(db, task.assignee_id, taskId, task.project_id, "deadline", "Prazo de tarefa atualizado", `${task.title} agora vence em ${payload.dueDate}.`);
      return json({ ok: true });
    }

    if (action === "add-comment") {
      const task = await first<TaskRow>(db, "SELECT * FROM tasks WHERE id=?", payload.taskId);
      if (!task) return json({ error: "Tarefa não encontrada." }, 404);
      const bodyText = String(payload.body || "").trim();
      if (!bodyText) return json({ error: "Escreva um comentário antes de enviar." }, 400);
      const createdAt = now();
      await db.batch([
        db.prepare("INSERT INTO comments (id,task_id,author_id,body,created_at) VALUES (?,?,?,?,?)").bind(id("com"), task.id, actor.id, bodyText.slice(0, 1200), createdAt),
        db.prepare("INSERT INTO activities (id,project_id,task_id,actor_id,kind,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(id("act"), task.project_id, task.id, actor.id, "comment", `comentou em ${task.title}`, createdAt),
      ]);
      return json({ ok: true });
    }

    if (action === "add-subtask") {
      const task = await first<TaskRow>(db, "SELECT * FROM tasks WHERE id=?", payload.taskId);
      if (!task) return json({ error: "Tarefa não encontrada." }, 404);
      if (!canManage(actor) && task.assignee_id !== actor.id) return json({ error: "Você só pode editar subtarefas das tarefas atribuídas ao seu perfil." }, 403);
      const title = String(payload.title || "").trim();
      if (!title) return json({ error: "Informe o nome da subtarefa." }, 400);
      const position = await first<{ next: number }>(db, "SELECT COALESCE(MAX(position),-1)+1 AS next FROM subtasks WHERE task_id=?", task.id);
      await db.prepare("INSERT INTO subtasks (id,task_id,title,done,position) VALUES (?,?,?,?,?)").bind(id("sub"), task.id, title.slice(0, 180), 0, position?.next ?? 0).run();
      await log(db, task.project_id, task.id, actor.id, "checklist", `adicionou a subtarefa ${title}`);
      return json({ ok: true });
    }

    if (action === "toggle-subtask") {
      const subtask = await first<{ id: string; task_id: string; title: string }>(db, "SELECT id,task_id,title FROM subtasks WHERE id=?", payload.subtaskId);
      if (!subtask) return json({ error: "Subtarefa não encontrada." }, 404);
      const task = await first<TaskRow>(db, "SELECT * FROM tasks WHERE id=?", subtask.task_id);
      if (!task || (!canManage(actor) && task.assignee_id !== actor.id)) return json({ error: "Você não pode alterar esta subtarefa." }, 403);
      await db.prepare("UPDATE subtasks SET done=CASE done WHEN 1 THEN 0 ELSE 1 END WHERE id=?").bind(subtask.id).run();
      await log(db, task.project_id, task.id, actor.id, "checklist", `atualizou a subtarefa ${subtask.title}`);
      return json({ ok: true });
    }

    if (action === "mark-notification") {
      await db.prepare("UPDATE notifications SET read_at=? WHERE id=? AND user_id=?").bind(now(), payload.notificationId, actor.id).run();
      return json({ ok: true });
    }

    if (action === "update-project") {
      if (!canManage(actor)) return json({ error: "Seu perfil não pode editar projetos." }, 403);
      const project = await first<{ id: string; name: string }>(db, "SELECT id,name FROM projects WHERE id=?", payload.projectId);
      if (!project) return json({ error: "Projeto não encontrado." }, 404);
      const incoming = payload.project || {};
      if (incoming.status && !["planning", "in_progress", "at_risk", "completed"].includes(incoming.status)) return json({ error: "Situação de projeto inválida." }, 400);
      const updates: string[] = [];
      const values: unknown[] = [];
      for (const [key, column] of [["name","name"],["description","description"],["goal","goal"],["priority","priority"],["status","status"],["startDate","start_date"],["endDate","end_date"]] as const) {
        if (incoming[key] !== undefined) { updates.push(`${column}=?`); values.push(incoming[key]); }
      }
      if (!updates.length) return json({ ok: true });
      values.push(project.id);
      await db.prepare(`UPDATE projects SET ${updates.join(",")} WHERE id=?`).bind(...values).run();
      await log(db, project.id, null, actor.id, "project", `atualizou os dados de ${project.name}`);
      return json({ ok: true });
    }

    return json({ error: "Ação não reconhecida." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível salvar a alteração.";
    return json({ error: message }, 500);
  }
}
