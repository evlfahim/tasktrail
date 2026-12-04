import { Plugin, Notice, ItemView, WorkspaceLeaf, SettingTab, App, PluginSettingTab } from 'obsidian';
import { listTasks, pickNextAction, staleReasons } from '../../core/src/index.js';

const VIEW_TYPE = 'tasktrail-next-action';

function vaultDir(app: App): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const base = (app.vault as any)?.adapter?.basePath;
  return base ? `${base}/tasks` : 'tasks';
}

export default class TaskTrailPlugin extends Plugin {
  async onload() {
    this.registerView(VIEW_TYPE, (leaf) => new NextActionView(leaf, this.app));
    this.addCommand({
      id: 'next-action',
      name: 'TaskTrail: Next action',
      callback: () => this.showNextAction(),
    });
    this.addRibbonIcon('check-circle-2', 'TaskTrail: Next action', () => this.showNextAction());
    this.addSettingTab(new TaskTrailSettingTab(this.app, this));
  }

  showNextAction() {
    const tasks = listTasks(vaultDir(this.app));
    const result = pickNextAction(tasks);
    if (!result) {
      new Notice('TaskTrail: no open tasks — trail is clear');
      return;
    }
    new Notice(`TaskTrail next: ${result.task.title} — ${result.next}`);
  }
}

class NextActionView extends ItemView {
  constructor(leaf: WorkspaceLeaf, private app: App) { super(leaf); }
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'TaskTrail'; }
  async onOpen() {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass('tasktrail-view');
    const tasks = listTasks(vaultDir(this.app));
    const result = pickNextAction(tasks);
    const hero = container.createEl('div', { cls: 'tasktrail-hero' });
    hero.createEl('h2', { text: 'Next action' });
    if (result) {
      hero.createEl('p', { cls: 'tasktrail-next', text: result.next });
      hero.createEl('p', { cls: 'tasktrail-task', text: result.task.title });
      const reasons = staleReasons(result.task);
      if (reasons.length) hero.createEl('p', { cls: 'tasktrail-stale', text: reasons.join(' · ') });
    } else {
      hero.createEl('p', { text: 'No open tasks.' });
    }
    const list = container.createEl('ul', { cls: 'tasktrail-list' });
    for (const t of tasks.filter(t => t.status === 'open')) {
      const li = list.createEl('li');
      li.createEl('strong', { text: t.title });
      li.createEl('span', { text: ` — ${t.next}` });
      const reasons = staleReasons(t);
      if (reasons.length) li.createEl('em', { cls: 'tasktrail-stale', text: reasons.join(', ') });
    }
  }
  async onClose() {}
}

class TaskTrailSettingTab extends PluginSettingTab {
  constructor(app: App, plugin: TaskTrailPlugin) { super(app, plugin); }
  display() {
    const el = this.containerEl;
    el.empty();
    el.createEl('h2', { text: 'TaskTrail' });
    el.createEl('p', { text: 'Tasks are read from the vault tasks/ folder. Use the TaskTrail: Next action command to see the single next action.' });
  }
}
