import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand">FlowSign</Link>
        {user ? (
          <nav>
            <Link to="/documents/new">New document</Link>
            <span className="who">{user.name} ({user.role})</span>
            <button className="btn ghost" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
          </nav>
        ) : (
          <nav>
            <Link to="/login">Log in</Link>
            <Link to="/register">Create account</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
