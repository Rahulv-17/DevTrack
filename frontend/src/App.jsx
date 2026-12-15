import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectCreate from './pages/ProjectCreate';
import ProjectEdit from './pages/ProjectEdit';
import Tasks from './pages/Tasks';
import TaskCreate from './pages/TaskCreate';
import TaskEdit from './pages/TaskEdit';
import Board from './pages/Board';

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />

          {/* Protected routes: signed-out visitors go to /login */}
          <Route element={<ProtectedRoute />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/new" element={<ProjectCreate />} />
            <Route path="projects/:id/edit" element={<ProjectEdit />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/new" element={<TaskCreate />} />
            <Route path="tasks/:id/edit" element={<TaskEdit />} />
            <Route path="board" element={<Board />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
