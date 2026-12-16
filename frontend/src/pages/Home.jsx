import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconArrowRight,
  IconCheckSquare,
  IconFolder,
  IconKanban,
  IconSpark,
} from '../components/Icons';

// Landing page in the obsidian-emerald bento style.
function Home() {
  const { user } = useAuth();

  const cards = [
    {
      title: 'Projects & Deadlines',
      tag: '01 / WORKSPACE',
      text: 'Organize development sprints into projects with start dates, deadlines, and live progress statuses.',
      to: '/projects',
      link: 'Explore Projects',
      icon: IconFolder,
    },
    {
      title: 'Smart Task Filtering',
      tag: '02 / EXECUTION',
      text: 'Prioritize deliverables with due dates, then search and filter instantly across projects and statuses.',
      to: '/tasks',
      link: 'Manage Tasks',
      icon: IconCheckSquare,
    },
    {
      title: 'Live Kanban Board',
      tag: '03 / FLOW',
      text: 'Drag tasks across To Do, In Progress, and Completed — every status change persists to MongoDB.',
      to: '/board',
      link: 'Open Kanban',
      icon: IconKanban,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0a0d14]/90 px-6 py-14 text-center shadow-2xl sm:px-12 sm:py-20">
        {/* Ambient emerald-teal glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-teal-500/15 blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/10 px-3.5 py-1 font-mono text-xs font-medium text-teal-300">
            <IconSpark className="h-3.5 w-3.5" />
            MERN Developer Workspace
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Ship software faster with{' '}
            <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-lime-300 bg-clip-text text-transparent">
              DevTrack
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Plan projects, track tasks with priorities and due dates, and move work
            across a live Kanban board — isolated per developer account and backed by MongoDB.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-3.5">
            {user ? (
              <>
                <Link to="/dashboard" className="btn-primary px-6 py-3">
                  Go to Overview
                  <IconArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/board" className="btn-secondary px-6 py-3">
                  Open Board
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn-primary px-6 py-3">
                  Create Free Account
                  <IconArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn-secondary px-6 py-3">
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 pb-8 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="bento-card-hover flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-medium tracking-wider text-teal-400/80">
                    {card.tag}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-teal-300">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-white">
                  {card.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {card.text}
                </p>
              </div>
              <Link
                to={card.to}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-teal-300 transition-colors hover:text-teal-200"
              >
                {card.link}
                <IconArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Home;
