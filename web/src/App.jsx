import React, { useEffect, useMemo, useState } from 'react';

const today = () => new Date().toISOString().slice(0, 10);

function staleReasons(t, todayStr) {
  if (t.status !== 'open') return [];
  const reasons = [];
  if (t.due && t.due < todayStr) reasons.push(`overdue by ${Math.round((Date.parse(todayStr) - Date.parse(t.due)) / 86400000)}d`);
  const untouched = Math.round((Date.parse(todayStr) - Date.parse(t.updated)) / 86400000);
  if (untouched >= 7) reasons.push(`untouched for ${untouched}d`);
  if (t.waitingOn) reasons.push(`waiting on ${t.waitingOn}`);
  return reasons;
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [next, setNext] = useState(null);
  const [error, setError] = useState(null);
  const [filterOwner, setFilterOwner] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStale, setFilterStale] = useState(false);
  const [filterStatus, setFilterStatus] = useState('open');

  useEffect(() => {
    fetch('/api/tasks').then(r => r.json()).then(d => setTasks(d.tasks || [])).catch(e => setError(String(e)));
    fetch('/api/next').then(r => r.json()).then(d => setNext(d.next)).catch(() => {});
  }, []);

  const owners = useMemo(() => [...new Set(tasks.map(t => t.owner).filter(Boolean))].sort(), [tasks]);
  const projects = useMemo(() => [...new Set(tasks.map(t => t.project).filter(Boolean))].sort(), [tasks]);
  const t = today();

  const filtered = tasks.filter(task => {
    if (filterStatus !== 'all' && task.status !== filterStatus) return false;
    if (filterOwner && task.owner !== filterOwner) return false;
    if (filterProject && task.project !== filterProject) return false;
    if (filterStale && staleReasons(task, t).length === 0) return false;
    return true;
  }).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));

  return (
    <div className="app">
      <header>
        <h1>TaskTrail</h1>
        <p className="tagline">Local-first task trail — every task ends in one next action.</p>
      </header>

      <section className="hero">
        {next ? (
          <>
            <div className="hero-label">One next action</div>
            <div className="hero-next">{next.next}</div>
            <div className="hero-task">{next.task.title}{next.task.owner ? ` · ${next.task.owner}` : ''}{next.task.due ? ` · due ${next.task.due}` : ''}</div>
            {next.reasons?.length > 0 && <div className="hero-reasons">{next.reasons.map((r, i) => <span key={i} className="badge stale">{r}</span>)}</div>}
          </>
        ) : (
          <div className="hero-empty">No open tasks — the trail is clear.</div>
        )}
      </section>

      {error && <div className="error">{error}</div>}

      <section className="filters">
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="open">Open</option>
          <option value="all">All</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
          <option value="merged">Merged</option>
        </select>
        <select value={filterOwner} onChange={e => setFilterOwner(e.target.value)}>
          <option value="">All owners</option>
          {owners.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select value={filterProject} onChange={e => setFilterProject(e.target.value)}>
          <option value="">All projects</option>
          {projects.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <label className="checkbox"><input type="checkbox" checked={filterStale} onChange={e => setFilterStale(e.target.checked)} /> Stale only</label>
        <span className="count">{filtered.length} task{filtered.length === 1 ? '' : 's'}</span>
      </section>

      <section className="board">
        {filtered.map(task => {
          const reasons = staleReasons(task, t);
          return (
            <article key={task.id} className={`card status-${task.status}`}>
              <div className="card-top">
                <span className={`status-pill ${task.status}`}>{task.status}</span>
                {task.project && <span className="project">{task.project}</span>}
              </div>
              <h2>{task.title}</h2>
              <div className="meta">
                {task.owner && <span>👤 {task.owner}</span>}
                {task.due && <span className={task.due < t && task.status === 'open' ? 'due overdue' : 'due'}>📅 {task.due}</span>}
                {task.waitingOn && <span>⏳ waiting on {task.waitingOn}</span>}
              </div>
              <div className="next-line"><strong>Next:</strong> {task.next}</div>
              {reasons.length > 0 && <div className="badges">{reasons.map((r, i) => <span key={i} className="badge stale">{r}</span>)}</div>}
              {task.evidence?.length > 0 && <div className="evidence">{task.evidence.map((e, i) => <span key={i} className="ev">{e.kind}: {e.ref}</span>)}</div>}
            </article>
          );
        })}
        {filtered.length === 0 && <div className="empty">No tasks match the filters.</div>}
      </section>
    </div>
  );
}
