import Navbar from './Navbar';
import { Outlet } from 'react-router-dom';

// Dark app shell: slate-950 page with a max-width content column.
function Layout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <main className="py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
