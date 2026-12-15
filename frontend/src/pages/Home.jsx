import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Landing page. Signed-out visitors get Login/Register calls to action;
// signed-in users go straight to their dashboard and board.
function Home() {
  const { user } = useAuth();

  const cards = [
    {
      title: 'Projects',
      text: 'Organize your development work into projects with deadlines and statuses.',
      to: '/projects',
      link: 'View Projects',
    },
    {
      title: 'Tasks',
      text: 'Break projects into tasks with priorities and due dates, then search and filter them.',
      to: '/tasks',
      link: 'View Tasks',
    },
    {
      title: 'Kanban Board',
      text: 'Drag tasks across To Do, In Progress and Completed — every move is saved instantly.',
      to: '/board',
      link: 'Open Board',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="py-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          DevTrack
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-400">
          Developer Project and Task Management — plan projects, track tasks
          on a Kanban board, and see your progress at a glance.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-500"
              >
                Go to Dashboard
              </Link>
              <Link
                to="/board"
                className="rounded-lg border border-slate-700 px-6 py-3 font-medium text-slate-200 transition-colors hover:bg-slate-800"
              >
                Open Board
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-500"
              >
                Get Started
              </Link>
              <Link
                to="/login"
                className="rounded-lg border border-slate-700 px-6 py-3 font-medium text-slate-200 transition-colors hover:bg-slate-800"
              >
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 pb-10 md:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
          >
            <h2 className="text-xl font-semibold text-white">{card.title}</h2>
            <p className="mt-2 text-slate-400">{card.text}</p>
            <Link
              to={card.to}
              className="mt-4 inline-block text-sm font-medium text-indigo-400 hover:text-indigo-300"
            >
              {card.link} →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Home;
