import { useState } from 'react';
import { api } from '../../services/api.js';
import BrandLogo from '../../components/BrandLogo.jsx';

export default function AuthPage({ onAuthenticated, onContinueShopping }) {
  const [mode, setMode] = useState('login');
  const [fields, setFields] = useState({ name: '', email: '', password: '', address: '', contactNumber: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const updateField = (event) => setFields((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: JSON.stringify(mode === 'login' ? { email: fields.email, password: fields.password } : fields),
      });
      onAuthenticated(payload.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  return <main className="auth-page">
    <div className="auth-card">
      <div className="auth-aside"><button className="auth-wordmark" onClick={onContinueShopping}><BrandLogo /></button><div className="auth-aside-copy"><span className="eyebrow">A PLACE FOR YOUR EVERYDAY</span><h1>Time looks<br />good <em>on you.</em></h1><p>Your pieces, your orders, all in one considered place.</p></div><span className="auth-aside-foot">MOMENTUM · DESIGNED TO STAY</span></div>
      <div className="auth-form-side"><button className="auth-back" onClick={onContinueShopping}>← &nbsp; Back to the collection</button><div className="auth-form-heading"><div className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'A GOOD PLACE TO BEGIN'}</div><h2>{mode === 'login' ? 'Sign in to your account.' : 'Create your account.'}</h2><p>{mode === 'login' ? 'Pick up right where you left off.' : 'Keep your details and orders close at hand.'}</p></div>
        <div className="auth-mode-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Sign in</button><button className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>Create account</button></div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && <label>Full name<input autoComplete="name" name="name" value={fields.name} onChange={updateField} required minLength={2} maxLength={100} placeholder="Your name" /></label>}
          <label>Email address<input autoComplete="email" name="email" type="email" value={fields.email} onChange={updateField} required maxLength={254} placeholder="you@example.com" /></label>
          <label>Password<input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} name="password" type="password" value={fields.password} onChange={updateField} required minLength={mode === 'register' ? 12 : undefined} maxLength={128} placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'} /></label>
          {mode === 'register' && <><label>Address <span className="optional-label">OPTIONAL</span><textarea autoComplete="street-address" name="address" value={fields.address} onChange={updateField} maxLength={400} rows={2} placeholder="Street, city, postal code" /></label><label>Contact number <span className="optional-label">OPTIONAL</span><input autoComplete="tel" name="contactNumber" type="tel" value={fields.contactNumber} onChange={updateField} maxLength={32} placeholder="Your phone number" /></label></>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="button button-dark auth-submit" type="submit" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'}<span>→</span></button>
        </form>
        <p className="auth-safe-note">Your details are kept private and used only for your Momentum account.</p>
      </div>
    </div>
  </main>;
}
