import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLogin } from '../context/AuthContext';
import api from '../services/api';

const RegisterPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useLogin();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Backend forces role = Developer, accepts name/email/password
      const response = await api.post('/auth/register', { name, email, password });
      const payload = response.error ? null : response;

      if (payload && payload.success) {
        // Register response has no token; login to obtain one
        try {
          const loginResp = await api.post('/auth/login', { email, password });
          const lp = loginResp.error ? null : loginResp;
          if (lp && lp.success) {
            login(lp.token, lp.user);
          }
        } catch (loginErr) {
          // If auto-login fails, still navigate to login
        }
        navigate('/');
      } else {
        setError(payload?.error || 'Registration failed.');
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || err.message;
      setError(msg || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page page-register">
      <div className="login-card">
        <h2>Create Developer Account</h2>
        <p className="muted">Public registration always creates a Developer account.</p>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password (min 8 characters)</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <div className="login-links">
          <span>Already have an account? </span>
          <Link to="/login" className="link">Login</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;