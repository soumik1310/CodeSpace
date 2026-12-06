import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch } from 'react-redux';
import { ArrowRight, Code2, Eye, EyeOff, Lock, Mail, Terminal, User } from 'lucide-react';
import { loginUser, registerUser } from '../authSlice';
import ThemeToggle from '../components/ThemeToggle';
import Globe from '../components/Globe';
import '../landing.css';

/* Field names (emailId, password, firstName) match what the backend expects. */
const loginSchema = z.object({
  emailId: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

// The backend uses validator.isStrongPassword, so mirror its rules here.
const signupSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(3, 'Name must be at least 3 characters')
    .max(20, 'Name must be 20 characters or fewer'),
  emailId: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[a-z]/, 'Add a lowercase letter')
    .regex(/[A-Z]/, 'Add an uppercase letter')
    .regex(/[0-9]/, 'Add a number')
    .regex(/[^A-Za-z0-9]/, 'Add a symbol (e.g. ! @ #)'),
});

const PATHS = { login: '/login', reg: '/signup' };

function PasswordField({ id, placeholder, autoComplete, error, registerProps }) {
  const [show, setShow] = useState(false);
  return (
    <div className="cs-field">
      <div className="cs-inputwrap">
        <Lock className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />
        <input
          id={id}
          className="cs-input"
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          aria-label="Password"
          autoComplete={autoComplete}
          aria-invalid={error ? 'true' : 'false'}
          {...registerProps}
        />
        <button
          type="button"
          className="cs-eye"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <Eye size={18} strokeWidth={1.8} /> : <EyeOff size={18} strokeWidth={1.8} />}
        </button>
      </div>
      {error && <p className="cs-err" role="alert">{error.message}</p>}
    </div>
  );
}

function TextField({ id, icon, type, placeholder, label, autoComplete, error, registerProps }) {
  return (
    <div className="cs-field">
      <div className="cs-inputwrap">
        {icon}
        <input
          id={id}
          className="cs-input"
          type={type}
          placeholder={placeholder}
          aria-label={label}
          autoComplete={autoComplete}
          aria-invalid={error ? 'true' : 'false'}
          {...registerProps}
        />
      </div>
      {error && <p className="cs-err" role="alert">{error.message}</p>}
    </div>
  );
}

function SubmitButton({ busy, children }) {
  return (
    <button type="submit" className="cs-submit" disabled={busy}>
      {busy ? (
        <span className="cs-spin" aria-label="Please wait" />
      ) : (
        <>
          {children}
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        </>
      )}
    </button>
  );
}

// `initialView` is accepted for compatibility with App.jsx; the page is always the login / sign-up screen now.
function Landing({ initialTab = 'login' }) {
  const dispatch = useDispatch();
  const [tab, setTab] = useState(initialTab === 'register' ? 'reg' : 'login');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');

  const loginForm = useForm({ resolver: zodResolver(loginSchema) });
  const signupForm = useForm({ resolver: zodResolver(signupSchema) });

  const go = (to) => {
    if (to === tab) return;
    setTab(to);
    setServerError('');
    setNotice('');
    // keep the URL in sync (/login <-> /signup) without remounting the page
    try { window.history.replaceState(window.history.state, '', PATHS[to]); } catch { /* ignore */ }
  };

  const submit = (action) => async (data) => {
    setBusy(true);
    setServerError('');
    try {
      await dispatch(action(data)).unwrap();
      // on success authSlice flips isAuthenticated and App redirects to "/"
    } catch (err) {
      const msg = err?.response?.data;
      setServerError(
        typeof msg === 'string' && msg
          ? msg.replace(/^(Error:\s*)+/i, '')
          : 'Something went wrong. Please try again.'
      );
      setBusy(false);
    }
  };

  const isLogin = tab === 'login';

  return (
    <div className="cs-landing">
      <div className="cs-theme-toggle">
        <ThemeToggle className="cs-icon-btn" />
      </div>

      <div className="cs-shell">
        {/* ── Left: brand, features, globe ── */}
        <section className="cs-left" aria-label="CodeSpace">
          <div className="cs-brand">
            <h1 className="cs-logo-big">
              Code<span>Space</span>
            </h1>
            <p className="cs-slogan">Code. Compile. Solve.</p>
          </div>

          <div className="cs-features">
            <div className="cs-feat">
              <span className="cs-feat-ico"><Terminal size={20} strokeWidth={1.8} aria-hidden="true" /></span>
              <div>
                <h3>Built-in Compiler</h3>
                <p>Write, run and test your code instantly.</p>
              </div>
            </div>
            <span className="cs-feat-sep" aria-hidden="true" />
            <div className="cs-feat">
              <span className="cs-feat-ico"><Code2 size={20} strokeWidth={1.8} aria-hidden="true" /></span>
              <div>
                <h3>Curated Problems</h3>
                <p>Practice coding problems from easy to hard.</p>
              </div>
            </div>
          </div>

          <Globe className="cs-globe-slot" />
        </section>

        {/* ── Right: auth card ── */}
        <section className="cs-card" aria-label="Account">
          <div className="cs-tabs" role="tablist">
            <span className="cs-tab-bg" style={{ transform: isLogin ? 'translateX(0)' : 'translateX(100%)' }} />
            <button
              type="button" role="tab" id="cs-t-login" className="cs-tab"
              aria-selected={isLogin} aria-controls="cs-p-login"
              onClick={() => go('login')}
            >Login</button>
            <button
              type="button" role="tab" id="cs-t-reg" className="cs-tab"
              aria-selected={!isLogin} aria-controls="cs-p-reg"
              onClick={() => go('reg')}
            >Sign Up</button>
          </div>

          {isLogin ? (
            <form
              key="login" className="cs-panel" id="cs-p-login" role="tabpanel" aria-labelledby="cs-t-login"
              noValidate onSubmit={loginForm.handleSubmit(submit(loginUser))}
            >
              <h2 className="cs-h2">Welcome Back</h2>
              <p className="cs-sub">Sign in to continue to CodeSpace</p>

              {serverError && <p className="cs-server-err" role="alert">{serverError}</p>}
              {notice && <p className="cs-notice" role="status">{notice}</p>}

              <TextField
                id="cs-login-email" type="email" placeholder="Email Address" label="Email address" autoComplete="email"
                icon={<Mail className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />}
                error={loginForm.formState.errors.emailId}
                registerProps={loginForm.register('emailId')}
              />
              <PasswordField
                id="cs-login-password" placeholder="Password" autoComplete="current-password"
                error={loginForm.formState.errors.password}
                registerProps={loginForm.register('password')}
              />

              <div className="cs-row">
                <label className="cs-check">
                  <input type="checkbox" defaultChecked />
                  <span>Remember me</span>
                </label>
                <button
                  type="button" className="cs-link"
                  onClick={() => setNotice('Password reset is not available yet. Please contact an admin.')}
                >
                  Forgot Password?
                </button>
              </div>

              <SubmitButton busy={busy}>Log In</SubmitButton>

              <div className="cs-or"><span>OR</span></div>
              <p className="cs-alt">
                Don&apos;t have an account?{' '}
                <button type="button" className="cs-link" onClick={() => go('reg')}>Sign Up</button>
              </p>
            </form>
          ) : (
            <form
              key="reg" className="cs-panel" id="cs-p-reg" role="tabpanel" aria-labelledby="cs-t-reg"
              noValidate onSubmit={signupForm.handleSubmit(submit(registerUser))}
            >
              <h2 className="cs-h2">Create Account</h2>
              <p className="cs-sub">Join CodeSpace and start solving</p>

              {serverError && <p className="cs-server-err" role="alert">{serverError}</p>}

              <TextField
                id="cs-reg-name" type="text" placeholder="Full Name" label="Full name" autoComplete="name"
                icon={<User className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />}
                error={signupForm.formState.errors.firstName}
                registerProps={signupForm.register('firstName')}
              />
              <TextField
                id="cs-reg-email" type="email" placeholder="Email Address" label="Email address" autoComplete="email"
                icon={<Mail className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />}
                error={signupForm.formState.errors.emailId}
                registerProps={signupForm.register('emailId')}
              />
              <PasswordField
                id="cs-reg-password" placeholder="Password" autoComplete="new-password"
                error={signupForm.formState.errors.password}
                registerProps={signupForm.register('password')}
              />

              <SubmitButton busy={busy}>Sign Up</SubmitButton>

              <div className="cs-or"><span>OR</span></div>
              <p className="cs-alt">
                Already have an account?{' '}
                <button type="button" className="cs-link" onClick={() => go('login')}>Log In</button>
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

export default Landing;