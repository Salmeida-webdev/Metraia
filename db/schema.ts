import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  role: text("role", { enum: ["admin", "manager", "collaborator"] }).notNull(),
  initials: text("initials").notNull(),
  color: text("color").notNull(),
});

export const workspaces = sqliteTable("workspaces", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
});

export const workspaceMembers = sqliteTable("workspace_members", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  role: text("role").notNull(),
}, (table) => [uniqueIndex("workspace_member_unique").on(table.workspaceId, table.userId)]);

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  goal: text("goal").notNull(),
  ownerId: text("owner_id").notNull(),
  priority: text("priority").notNull(),
  status: text("status").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  cover: text("cover").notNull(),
  templateId: text("template_id"),
  createdAt: text("created_at").notNull(),
}, (table) => [index("projects_workspace_idx").on(table.workspaceId), index("projects_end_date_idx").on(table.endDate)]);

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  assigneeId: text("assignee_id").notNull(),
  creatorId: text("creator_id").notNull(),
  dueDate: text("due_date").notNull(),
  priority: text("priority").notNull(),
  status: text("status").notNull(),
  estimate: real("estimate").notNull().default(0),
  tags: text("tags").notNull().default("[]"),
  createdAt: text("created_at").notNull(),
}, (table) => [index("tasks_project_idx").on(table.projectId), index("tasks_assignee_idx").on(table.assigneeId), index("tasks_due_date_idx").on(table.dueDate), index("tasks_status_idx").on(table.status)]);

export const taskDependencies = sqliteTable("task_dependencies", {
  id: text("id").primaryKey(),
  taskId: text("task_id").notNull(),
  dependsOnId: text("depends_on_id").notNull(),
}, (table) => [uniqueIndex("task_dependency_unique").on(table.taskId, table.dependsOnId), index("task_dependency_task_idx").on(table.taskId)]);

export const subtasks = sqliteTable("subtasks", {
  id: text("id").primaryKey(),
  taskId: text("task_id").notNull(),
  title: text("title").notNull(),
  done: integer("done", { mode: "boolean" }).notNull().default(false),
  position: integer("position").notNull().default(0),
}, (table) => [index("subtasks_task_idx").on(table.taskId)]);

export const comments = sqliteTable("comments", {
  id: text("id").primaryKey(),
  taskId: text("task_id").notNull(),
  authorId: text("author_id").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("comments_task_idx").on(table.taskId), index("comments_created_idx").on(table.createdAt)]);

export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  taskId: text("task_id"),
  actorId: text("actor_id").notNull(),
  kind: text("kind").notNull(),
  message: text("message").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("activity_project_idx").on(table.projectId), index("activity_created_idx").on(table.createdAt)]);

export const templates = sqliteTable("templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  durationDays: integer("duration_days").notNull(),
  tasksJson: text("tasks_json").notNull(),
  cover: text("cover").notNull(),
});

export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  taskId: text("task_id"),
  projectId: text("project_id"),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  readAt: text("read_at"),
  createdAt: text("created_at").notNull(),
}, (table) => [index("notifications_user_idx").on(table.userId), index("notifications_created_idx").on(table.createdAt)]);
