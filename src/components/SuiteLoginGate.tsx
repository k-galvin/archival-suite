import React, { useState } from 'react';
import { signInWithEmailPassword } from '@archival/supabase';
import './SuiteLoginGate.scss';

export const SuiteLoginGate: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signInWithEmailPassword(email.trim(), password);
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      setPassword('');
    }
  };

  return (
    <div className="suite-login-gate">
      <div className="suite-login-gate__card">
        <div className="suite-login-gate__brand">
          <span className="suite-login-gate__dot" aria-hidden="true" />
          <span className="font-mono">ARCHIVAL</span>
        </div>

        <h1 className="suite-login-gate__title font-editorial">Private Archive</h1>
        <p className="suite-login-gate__sub">
          Sign in to open your personal volumes.
        </p>

        <form className="suite-login-gate__form" onSubmit={handleSubmit}>
          <label className="suite-login-gate__field">
            <span className="archival-overline">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>

          <label className="suite-login-gate__field">
            <span className="archival-overline">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </label>

          {error && <p className="suite-login-gate__error">{error}</p>}

          <button
            type="submit"
            className="suite-login-gate__submit font-mono"
            disabled={loading}
          >
            {loading ? 'SIGNING IN…' : 'SIGN IN'}
          </button>
        </form>
      </div>
    </div>
  );
};
