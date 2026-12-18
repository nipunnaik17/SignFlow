import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Enter your name');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Enter a valid email address');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setBusy(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card narrow" onSubmit={onSubmit} noValidate>
      <h1>Create account</h1>
      {error && <p className="alert">{error}</p>}
      <label>Full name<input value={form.name} onChange={set('name')} /></label>
      <label>Email<input type="email" value={form.email} onChange={set('email')} /></label>
      <label>Password<input type="password" value={form.password} onChange={set('password')} /></label>
      <label>Role
        <select value={form.role} onChange={set('role')}>
          <option value="employee">Employee – submits documents</option>
          <option value="manager">Manager – reviews documents</option>
        </select>
      </label>
      <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}
