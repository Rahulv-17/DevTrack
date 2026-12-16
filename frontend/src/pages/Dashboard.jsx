import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axiosInstance';
import { IconArrowRight, IconPlus, IconSpark } from '../components/Icons';

const STATUS_STYLES = {
  todo: 'border-teal-400/25 bg-teal-500/15 text-teal-300',
  'in-progress': 'border-lime-400/25 bg-lime-500/15 text-lime-300',
  completed: 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300',
};

const STATUS_LABELS = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

const PRIORITY_STYLES = {
  low: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
  high: 'border-rose-400/25 bg-rose-500/15 text-rose-300',
};

function formatDate(value) {
  return value ? value.slice(0, 10) : '—';
}

// Smooth cubic-bezier path builder through real data points.
function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function localDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Interactive 7-day task activity chart computed from real task timestamps.
function SprintPulseChart({ tasks }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const series = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = localDateKey(d);
      const label = d.toLocaleDateString([], { weekday: 'short' });
      const count = tasks.filter((t) => {
        const raw = t.updatedAt || t.createdAt;
        return raw ? localDateKey(new Date(raw)) === key : false;
      }).length;
      days.push({ key, label, count });
    }
    const maxCount = Math.max(1, ...days.map((d) => d.count));
    const width = 260;
    const height = 54;
    const padX = 10;
    const padY = 8;
    const points = days.map((day, idx) => ({
      ...day,
      x: padX + (idx * (width - padX * 2)) / (days.length - 1),
      y: height - padY - (day.count / maxCount) * (height - padY * 2),
    }));
    return { points, width, height };
  }, [tasks]);

  const activePoint =
    hoveredIdx !== null ? series.points[hoveredIdx] : series.points[series.points.length - 1];
  const linePath = buildSmoothPath(series.points);
  const areaPath = `${linePath} L ${series.points[series.points.length - 1].x} ${series.height} L ${series.points[0].x} ${series.height} Z`;

  return (
    <div>
      <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-teal-200/90">
        <span>
          {activePoint.label} ({activePoint.key.slice(5)})
        </span>
        <span>
          {activePoint.count} task{activePoint.count === 1 ? '' : 's'} active
        </span>
      </div>
      <svg viewBox={`0 0 ${series.width} ${series.height}`} className="mt-1.5 h-14 w-full overflow-visible">
        <defs>
          <linearGradient id="pulseStroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#a3e635" />
          </linearGradient>
          <linearGradient id="pulseFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(45,212,191,0.35)" />
            <stop offset="100%" stopColor="rgba(45,212,191,0)" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#pulseFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="url(#pulseStroke)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {series.points.map((pt, idx) => {
          const isActive =
            hoveredIdx === idx || (hoveredIdx === null && idx === series.points.length - 1);
          return (
            <g
              key={pt.key}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? '4' : '2.5'}
                fill={isActive ? '#a3e635' : '#2dd4bf'}
                stroke="#071316"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// Radial multi-ring SVG chart computed from real priority counts.
function PriorityRings({ highPct, mediumPct, lowPct }) {
  const rings = [
    { r: 44, pct: highPct, color: '#84cc16' },
    { r: 33, pct: mediumPct, color: '#2dd4bf' },
    { r: 22, pct: lowPct, color: '#10b981' },
  ];

  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90">
      {rings.map((ring) => {
        const c = 2 * Math.PI * ring.r;
        const dash = (ring.pct / 100) * c;
        return (
          <g key={ring.r}>
            <circle
              cx="60"
              cy="60"
              r={ring.r}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="7"
            />
            <circle
              cx="60"
              cy="60"
              r={ring.r}
              fill="none"
              stroke={ring.color}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${c}`}
            />
          </g>
        );
      })}
    </svg>
  );
}

// Dashboard: obsidian bento layout powered by live MongoDB data (/dashboard, /tasks, /projects).
function Dashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recordTab, setRecordTab] = useState('all');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, tasksRes, projectsRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/tasks'),
        api.get('/projects'),
      ]);
      setDashboard(dashRes.data);
      setTasks(tasksRes.data);
      setProjects(projectsRes.data);
    } catch {
      setError('Failed to load your dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const metrics = useMemo(() => {
    const total = dashboard?.totalTasks || 0;
    const completed = dashboard?.completedTasks || 0;
    const pending = dashboard?.pendingTasks || 0;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const inProgress = tasks.filter((t) => t.status === 'in-progress').length;
    const high = tasks.filter((t) => t.priority === 'high').length;
    const medium = tasks.filter((t) => t.priority === 'medium').length;
    const low = tasks.filter((t) => t.priority === 'low').length;

    const today = new Date(new Date().toDateString());
    const overdue = tasks.filter(
      (t) => t.dueDate && t.status !== 'completed' && new Date(t.dueDate) < today
    ).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);

    return {
      total,
      completed,
      pending,
      todo,
      inProgress,
      high,
      medium,
      low,
      overdue,
      completionRate,
      todoPct: pct(todo),
      inProgressPct: pct(inProgress),
      completedPct: pct(completed),
      highPct: pct(high),
      mediumPct: pct(medium),
      lowPct: pct(low),
    };
  }, [dashboard, tasks]);

  const filteredRecords = useMemo(() => {
    return tasks
      .filter((t) => {
        if (recordTab === 'pending' && t.status === 'completed') return false;
        if (recordTab === 'completed' && t.status !== 'completed') return false;
        return true;
      })
      .slice(0, 6);
  }, [tasks, recordTab]);

  // 12-segment neon progress bar reflecting real completed + in-progress vs todo ratio.
  const segments = useMemo(() => {
    const count = 12;
    if (metrics.total === 0) return Array(count).fill('empty');
    const completedSegs = Math.round((metrics.completed / metrics.total) * count);
    const inProgSegs = Math.round((metrics.inProgress / metrics.total) * count);
    return Array.from({ length: count }, (_, idx) => {
      if (idx < completedSegs) return 'completed';
      if (idx < completedSegs + inProgSegs) return 'in-progress';
      return 'todo';
    });
  }, [metrics]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
            Workspace Overview
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Welcome back, {user?.name}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/projects/new" className="btn-secondary">
            <IconPlus className="h-4 w-4 text-teal-300" />
            New Project
          </Link>
          <Link to="/tasks/new" className="btn-primary">
            <IconPlus className="h-4 w-4" />
            New Task
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-xl border border-rose-400/30 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17] lg:col-span-4" />
          <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17] lg:col-span-4" />
          <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17] lg:col-span-4" />
          <div className="h-72 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17] lg:col-span-5" />
          <div className="h-72 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17] lg:col-span-7" />
        </div>
      ) : dashboard ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Top-Left Bento Card: Completion Rate + Ambient Aura Panel */}
          <section className="bento-card flex flex-col justify-between p-5 lg:col-span-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  Completion Rate
                </p>
                <p className="mt-1 font-display text-4xl font-bold tabular-nums text-white">
                  {metrics.completionRate}%
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Done vs Total</p>
                <p className="mt-1 font-mono text-xs font-medium text-emerald-300">
                  {metrics.completed} / {metrics.total} tasks
                </p>
              </div>
            </div>

            <div className="relative mt-5 overflow-hidden rounded-2xl border border-teal-400/20 bg-gradient-to-br from-teal-950/80 via-[#0a1a1f] to-[#070b10] p-5">
              <div className="pointer-events-none absolute -bottom-8 -right-8 h-32 w-32 rounded-full bg-teal-400/20 blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-teal-300">
                    <IconSpark className="h-3.5 w-3.5" />
                    7-Day Activity Pulse
                  </span>
                  <p className="mt-1.5 text-sm font-medium text-slate-200">
                    {metrics.total === 0
                      ? 'Create your first project and task to start tracking progress.'
                      : metrics.pending === 0
                        ? 'All tracked tasks are completed.'
                        : `${metrics.pending} pending task${metrics.pending === 1 ? '' : 's'} across ${dashboard.totalProjects} project${dashboard.totalProjects === 1 ? '' : 's'}.`}
                  </p>
                </div>
                <Link
                  to="/board"
                  className="shrink-0 rounded-lg border border-teal-400/25 bg-teal-500/15 px-2.5 py-1 text-[11px] font-medium text-teal-200 transition-colors hover:bg-teal-500/25"
                >
                  Open Board
                </Link>
              </div>
              <SprintPulseChart tasks={tasks} />
            </div>
          </section>

          {/* Top-Center Bento Card: Projects & Tasks Counters */}
          <section className="bento-card flex flex-col justify-between p-5 lg:col-span-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  Projects & Task Load
                </p>
                <p className="mt-2 font-display text-4xl font-bold tabular-nums text-white">
                  {dashboard.totalTasks}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Total tasks in MongoDB</p>
              </div>
              <span className="rounded-full border border-teal-400/25 bg-teal-500/10 px-2.5 py-1 font-mono text-xs text-teal-300">
                {metrics.total > 0 ? `${100 - metrics.completionRate}% open` : '0% open'}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/[0.06] bg-[#090b11] p-4">
                <p className="font-mono text-xl font-bold tabular-nums text-white">
                  {dashboard.totalProjects}
                </p>
                <p className="mt-1 text-xs text-slate-400">Total Projects</p>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex -space-x-1.5">
                    {projects.slice(0, 3).map((p) => (
                      <span
                        key={p._id}
                        title={p.name}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-[#090b11] bg-teal-500/25 font-mono text-[10px] font-semibold text-teal-200"
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </span>
                    ))}
                    {projects.length === 0 && (
                      <span className="font-mono text-[11px] text-slate-600">None yet</span>
                    )}
                  </div>
                  <Link
                    to="/projects"
                    className="text-xs font-medium text-teal-300 hover:text-teal-200"
                  >
                    View
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.06] bg-[#090b11] p-4">
                <p className="font-mono text-xl font-bold tabular-nums text-emerald-300">
                  {dashboard.pendingTasks}
                </p>
                <p className="mt-1 text-xs text-slate-400">Pending Tasks</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-slate-500">
                    {metrics.inProgress} active
                  </span>
                  <Link
                    to="/board"
                    className="text-xs font-medium text-teal-300 hover:text-teal-200"
                  >
                    Board
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Top-Right Bento Card: Priority Distribution Rings */}
          <section className="bento-card flex flex-col justify-between p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  Priority Breakdown
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Computed from your {metrics.total} task{metrics.total === 1 ? '' : 's'}
                </p>
              </div>
              <Link
                to="/tasks"
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300 hover:text-white"
              >
                All Tasks
              </Link>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4">
              <PriorityRings
                highPct={metrics.highPct}
                mediumPct={metrics.mediumPct}
                lowPct={metrics.lowPct}
              />

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-lime-400" />
                    High
                  </span>
                  <span className="font-mono text-slate-200">
                    {metrics.high} ({metrics.highPct}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
                    Medium
                  </span>
                  <span className="font-mono text-slate-200">
                    {metrics.medium} ({metrics.mediumPct}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Low
                  </span>
                  <span className="font-mono text-slate-200">
                    {metrics.low} ({metrics.lowPct}%)
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom-Left Bento Card: Workflow Tracking & Segmented Progress */}
          <section className="bento-card flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white">
                  Workflow Distribution
                </h2>
                <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
                  {metrics.completedPct}% done
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold tabular-nums text-white">
                  {metrics.completed}
                </span>
                <span className="font-mono text-sm text-slate-500">
                  / {metrics.total} completed
                </span>
              </div>

              {/* 12-segment neon status bar */}
              <div className="mt-4 grid grid-cols-12 gap-1.5" aria-label="Task completion progress">
                {segments.map((kind, i) => (
                  <span
                    key={i}
                    className={`h-3 rounded-sm transition-colors ${
                      kind === 'completed'
                        ? 'bg-emerald-400'
                        : kind === 'in-progress'
                          ? 'bg-lime-400'
                          : kind === 'todo'
                            ? 'bg-teal-500/40'
                            : 'bg-white/[0.06]'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span className="h-2 w-2 rounded-sm bg-emerald-400" />
                  <span>Done ({metrics.completed})</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span className="h-2 w-2 rounded-sm bg-lime-400" />
                  <span>Active ({metrics.inProgress})</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span className="h-2 w-2 rounded-sm bg-teal-500/60" />
                  <span>To Do ({metrics.todo})</span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-gradient-to-r from-teal-500/10 to-transparent px-3.5 py-2.5 text-xs">
                <span className="font-mono uppercase tracking-wider text-teal-300">Status</span>
                <span className="text-slate-200">
                  {metrics.inProgress} in progress · {metrics.todo} queued
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#090b11] px-3.5 py-2.5 text-xs">
                <span className="font-mono uppercase tracking-wider text-amber-300">Attention</span>
                <span className={metrics.overdue > 0 ? 'font-medium text-rose-300' : 'text-slate-300'}>
                  {metrics.overdue} overdue task{metrics.overdue === 1 ? '' : 's'} · {metrics.high} high priority
                </span>
              </div>
            </div>
          </section>

          {/* Bottom-Right Bento Card: Recent Task Records with Tabs */}
          <section className="bento-card flex flex-col justify-between p-5 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Recent Tasks
                </h2>
                <Link
                  to="/tasks"
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-300 hover:text-teal-200"
                >
                  View all
                  <IconArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Filter Tabs */}
              <div className="mt-4 flex flex-wrap gap-2 border-b border-white/[0.06] pb-3">
                {[
                  { key: 'all', label: `All Tasks (${tasks.length})` },
                  { key: 'pending', label: `Pending (${metrics.pending})` },
                  { key: 'completed', label: `Completed (${metrics.completed})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRecordTab(tab.key)}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                      recordTab === tab.key
                        ? 'border border-teal-400/30 bg-teal-500/15 text-teal-200'
                        : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredRecords.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-[#090b11]/60 p-8 text-center">
                  <p className="text-sm text-slate-400">
                    {tasks.length === 0
                      ? 'No tasks yet. Create your first task to see it here.'
                      : 'No tasks match this view.'}
                  </p>
                  {tasks.length === 0 && (
                    <Link to="/tasks/new" className="btn-primary mt-4">
                      <IconPlus className="h-4 w-4" />
                      Create First Task
                    </Link>
                  )}
                </div>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.06] font-mono text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 pr-3 font-medium">Task</th>
                        <th className="hidden py-2.5 pr-3 font-medium sm:table-cell">Project</th>
                        <th className="hidden py-2.5 pr-3 font-medium md:table-cell">Due</th>
                        <th className="py-2.5 pr-3 font-medium">Priority</th>
                        <th className="py-2.5 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {filteredRecords.map((task) => (
                        <tr
                          key={task._id}
                          className="group transition-colors hover:bg-white/[0.02]"
                        >
                          <td className="py-3 pr-3">
                            <Link
                              to={`/tasks/${task._id}/edit`}
                              className="block max-w-[210px] truncate font-medium text-slate-100 group-hover:text-teal-300"
                            >
                              {task.title}
                            </Link>
                          </td>
                          <td className="hidden py-3 pr-3 text-xs text-slate-400 sm:table-cell">
                            {task.project?.name || '—'}
                          </td>
                          <td className="hidden py-3 pr-3 font-mono text-xs text-slate-400 md:table-cell">
                            {formatDate(task.dueDate)}
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[11px] capitalize ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
                            >
                              {task.priority}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[task.status] || STATUS_STYLES.todo}`}
                            >
                              {STATUS_LABELS[task.status] || task.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default Dashboard;
