import { useState } from 'react';
import { Activity, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (mode === 'register' && !name.trim()) return setError('Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    setSubmitting(true);
    try {
      if (mode === 'register') await register({ name: name.trim(), email: email.trim(), password });
      else await login({ email: email.trim(), password });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to sign in. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setEmail('demo@pulsewatch.dev');
    setPassword('Demo@1234');
    setError('');
  };

  return (
    <main className="auth-shell">
      <div className="auth-glow" />
      <section className="auth-card glass-card">
        <div className="brand-lockup auth-brand">
          <div className="brand-mark"><Activity size={21} strokeWidth={2.5} /></div>
          <span>pulse<span className="brand-accent">watch</span></span>
        </div>
        <div className="auth-heading">
          <p className="eyebrow">CLOUD OPERATIONS</p>
          <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p>Monitor incidents. Restore service. Stay ahead.</p>
        </div>
        <div className="auth-tabs" role="tablist">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Create account</button>
        </div>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && (
            <label className="field-label">Full name
              <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" />
            </label>
          )}
          <label className="field-label">Email address
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" />
          </label>
          <label className="field-label">Password
            <span className="password-wrap">
              <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in to dashboard' : 'Create account'} <ArrowRight size={17} />
          </button>
        </form>
        <button type="button" className="demo-button" onClick={fillDemo}><ShieldCheck size={16} /> Fill Demo Credentials</button>
        <p className="auth-footnote"><span className="online-dot" /> Systems operational · Secure session</p>
      </section>
      <p className="auth-caption">Real-time visibility for the services your team depends on.</p>
    </main>
  );
}
