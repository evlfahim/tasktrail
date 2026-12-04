"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// plugin/src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => TaskTrailPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// core/src/task.ts
var TASK_STATUSES = ["open", "done", "cancelled", "merged"];
function isTaskStatus(v) {
  return TASK_STATUSES.includes(v);
}
function createTask(partial) {
  const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  return {
    id: partial.id ?? `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: partial.title,
    next: partial.next,
    owner: partial.owner,
    due: partial.due,
    project: partial.project,
    waitingOn: partial.waitingOn,
    status: "open",
    created: partial.created ?? now,
    updated: now,
    evidence: []
  };
}

// core/src/markdown.ts
function parseEvidenceLine(line) {
  const m = line.match(/^\s*-\s*(file|url|note):\s*(.*)$/);
  if (!m) return null;
  const kind = m[1];
  const ref = m[2].trim();
  if (!ref) return null;
  return { kind, ref };
}
function parseTaskMarkdown(md) {
  const text = md.replace(/\r\n/g, "\n");
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fmMatch) throw new Error("Task markdown must start with a --- frontmatter block");
  const fm = fmMatch[1];
  const body = fmMatch[2].trim();
  const task = { evidence: [] };
  let inEvidence = false;
  for (const rawLine of fm.split("\n")) {
    const line = rawLine;
    if (/^\s*-\s*(file|url|note):/.test(line)) {
      const ev = parseEvidenceLine(line);
      if (ev) task.evidence.push(ev);
      inEvidence = true;
      continue;
    }
    inEvidence = false;
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2].trim();
    switch (key) {
      case "id":
        task.id = val;
        break;
      case "title":
        task.title = val;
        break;
      case "status":
        if (isTaskStatus(val)) task.status = val;
        break;
      case "owner":
        task.owner = val || void 0;
        break;
      case "due":
        task.due = val || void 0;
        break;
      case "project":
        task.project = val || void 0;
        break;
      case "next":
        task.next = val;
        break;
      case "waitingOn":
        task.waitingOn = val || void 0;
        break;
      case "mergedInto":
        task.mergedInto = val || void 0;
        break;
      case "cancelReason":
        task.cancelReason = val || void 0;
        break;
      case "created":
        task.created = val || void 0;
        break;
      case "updated":
        task.updated = val || void 0;
        break;
      case "evidence":
        inEvidence = true;
        break;
      default:
        break;
    }
  }
  if (!task.title) throw new Error("Task markdown missing required field: title");
  if (!task.next) throw new Error("Task markdown missing required field: next");
  const base = createTask({ title: task.title, next: task.next, id: task.id, created: task.created, owner: task.owner, due: task.due, project: task.project, waitingOn: task.waitingOn });
  const merged = {
    ...base,
    ...task,
    status: task.status ?? "open",
    evidence: task.evidence ?? [],
    updated: task.updated ?? base.updated,
    body: body || void 0
  };
  return merged;
}

// core/src/vault.ts
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
function ensureVault(dir) {
  if (!(0, import_node_fs.existsSync)(dir)) (0, import_node_fs.mkdirSync)(dir, { recursive: true });
}
function listTasks(dir) {
  ensureVault(dir);
  const files = (0, import_node_fs.readdirSync)(dir).filter((f) => f.endsWith(".md"));
  const tasks = [];
  for (const f of files) {
    try {
      tasks.push(parseTaskMarkdown((0, import_node_fs.readFileSync)((0, import_node_path.join)(dir, f), "utf8")));
    } catch {
    }
  }
  return tasks.sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.created.localeCompare(b.created));
}

// core/src/stale.ts
function daysBetween(a, b) {
  const ms = Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z");
  return Math.round(ms / 864e5);
}
function staleReasons(task, opts = {}) {
  if (task.status !== "open") return [];
  const today = opts.today ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const staleDays = opts.staleDays ?? 7;
  const reasons = [];
  if (task.due && task.due < today) reasons.push(`overdue by ${daysBetween(task.due, today)}d`);
  const untouched = daysBetween(task.updated, today);
  if (untouched >= staleDays) reasons.push(`untouched for ${untouched}d`);
  if (task.waitingOn) reasons.push(`waiting on ${task.waitingOn}`);
  return reasons;
}

// core/src/next.ts
function daysBetween2(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
}
function pickNextAction(tasks, opts = {}) {
  const today = opts.today ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const open = tasks.filter((t) => t.status === "open");
  if (open.length === 0) return null;
  const scored = open.map((t) => {
    const reasons = staleReasons(t, { today, staleDays: opts.staleDays });
    const overdueDays = t.due && t.due < today ? daysBetween2(t.due, today) : 0;
    const dueScore = t.due ? t.due < today ? 1e3 + overdueDays : 500 - daysBetween2(today, t.due) : 0;
    return { t, score: dueScore + reasons.length * 50 };
  });
  scored.sort((a, b) => b.score - a.score || (a.t.due ?? "9999").localeCompare(b.t.due ?? "9999"));
  const top = scored[0].t;
  return { task: top, next: top.next, reasons: staleReasons(top, { today, staleDays: opts.staleDays }) };
}

// plugin/src/main.ts
var VIEW_TYPE = "tasktrail-next-action";
function vaultDir(app) {
  const base = app.vault?.adapter?.basePath;
  return base ? `${base}/tasks` : "tasks";
}
var TaskTrailPlugin = class extends import_obsidian.Plugin {
  async onload() {
    this.registerView(VIEW_TYPE, (leaf) => new NextActionView(leaf, this.app));
    this.addCommand({
      id: "next-action",
      name: "TaskTrail: Next action",
      callback: () => this.showNextAction()
    });
    this.addRibbonIcon("check-circle-2", "TaskTrail: Next action", () => this.showNextAction());
    this.addSettingTab(new TaskTrailSettingTab(this.app, this));
  }
  showNextAction() {
    const tasks = listTasks(vaultDir(this.app));
    const result = pickNextAction(tasks);
    if (!result) {
      new import_obsidian.Notice("TaskTrail: no open tasks \u2014 trail is clear");
      return;
    }
    new import_obsidian.Notice(`TaskTrail next: ${result.task.title} \u2014 ${result.next}`);
  }
};
var NextActionView = class extends import_obsidian.ItemView {
  constructor(leaf, app) {
    super(leaf);
    this.app = app;
  }
  app;
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "TaskTrail";
  }
  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();
    container.addClass("tasktrail-view");
    const tasks = listTasks(vaultDir(this.app));
    const result = pickNextAction(tasks);
    const hero = container.createEl("div", { cls: "tasktrail-hero" });
    hero.createEl("h2", { text: "Next action" });
    if (result) {
      hero.createEl("p", { cls: "tasktrail-next", text: result.next });
      hero.createEl("p", { cls: "tasktrail-task", text: result.task.title });
      const reasons = staleReasons(result.task);
      if (reasons.length) hero.createEl("p", { cls: "tasktrail-stale", text: reasons.join(" \xB7 ") });
    } else {
      hero.createEl("p", { text: "No open tasks." });
    }
    const list = container.createEl("ul", { cls: "tasktrail-list" });
    for (const t of tasks.filter((t2) => t2.status === "open")) {
      const li = list.createEl("li");
      li.createEl("strong", { text: t.title });
      li.createEl("span", { text: ` \u2014 ${t.next}` });
      const reasons = staleReasons(t);
      if (reasons.length) li.createEl("em", { cls: "tasktrail-stale", text: reasons.join(", ") });
    }
  }
  async onClose() {
  }
};
var TaskTrailSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
  }
  display() {
    const el = this.containerEl;
    el.empty();
    el.createEl("h2", { text: "TaskTrail" });
    el.createEl("p", { text: "Tasks are read from the vault tasks/ folder. Use the TaskTrail: Next action command to see the single next action." });
  }
};
