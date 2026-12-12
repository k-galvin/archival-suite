import React, { useState } from 'react';
import { X } from 'lucide-react';
import { signInWithEmailPassword, signOutSupabase } from '@archival/supabase';
import { Session } from '@supabase/supabase-js';
import './SuiteAuthModal.scss';

interface SuiteAuthModalProps {
  isOpen: boolean;
  session: Session | null;
  onClose: () => void;
}

export const SuiteAuthModal: React.FC<SuiteAuthModalProps> = ({ isOpen, session, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signInWithEmailPassword(email.trim(), password);
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      setPassword('');
      onClose();
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await signOutSupabase();
    setLoading(false);
    onClose();
  };

  return (
    <div className="suite-auth-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="suite-auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="suite-auth-modal__header">
          <div>
            <span className="archival-overline text-accent">ARCHIVAL ACCOUNT</span>
            <h2>{session ? 'Archival Account' : 'Authenticate'}</h2>
          </div>
          <button type="button" className="suite-auth-modal__close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {session ? (
          <div className="suite-auth-modal__signed-in">
            <p className="suite-auth-modal__status">
              Signed in as <strong>{session.user.email}</strong>
            </p>
            <p className="suite-auth-modal__hint">
              Your archive stays synced across Wardrobe, Beauty, Field Guide, Travel, Books, Cinema, Records, Recipes, and Wellness.
            </p>
            <button
              type="button"
              className="archival-btn-secondary"
              onClick={handleSignOut}
              disabled={loading}
            >
              {loading ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        ) : (
          <form className="suite-auth-modal__form" onSubmit={handleSignIn}>
            <label>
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
            <label>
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
            {error && <p className="suite-auth-modal__error">{error}</p>}
            <button type="submit" className="archival-btn-primary" disabled={loading}>
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
