import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch } from 'react-redux';
import { ArrowRight, Code2, Eye, EyeOff, Lock, Mail, Menu, Play, User, X } from 'lucide-react';
import { loginUser, registerUser } from '../authSlice';
import ThemeToggle from '../components/ThemeToggle';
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

const NAV = [
  { label: 'Home', id: 'top' },
  { label: 'Explore', id: 'explore' },
  { label: 'Problems', id: 'problems' },
  { label: 'Learn', id: 'learn' },
  { label: 'About', id: 'about' },
];

const FEATURES = [
  { title: 'Practice mode', body: 'Pick a problem, write your solution and run it against the test cases before you submit.' },
  { title: 'Compiler mode', body: 'Just want to try something? Run code in any supported language without a problem attached.' },
  { title: 'Code together', body: 'Start a room from a problem and share the invite link so everyone edits the same code.' },
  { title: 'Get unstuck', body: 'Ask the built-in AI chat about the problem you have open, or watch the video editorial.' },
];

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
    <button type="submit" className="cs-btn cs-submit" disabled={busy}>
      {busy ? <span className="cs-spin" aria-label="Please wait" /> : (
        <>
          {children}
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </>
      )}
    </button>
  );
}

function Landing({ initialTab = 'login', initialView = 'auth' }) {
  const dispatch = useDispatch();
  const [tab, setTab] = useState(initialTab === 'register' ? 'reg' : 'login');
  const [view, setView] = useState(initialView); // 'hero' (demo) | 'auth' (login/register)
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const stageRef = useRef(null);

  const loginForm = useForm({ resolver: zodResolver(loginSchema) });
  const signupForm = useForm({ resolver: zodResolver(signupSchema) });

  const go = (to) => {
    if (to === tab) return;
    setTab(to);
    setServerError('');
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

  // demo card -> login/register card
  const openAuth = (to = 'login') => {
    setView('auth');
    setTab(to);
    setServerError('');
    try { window.history.replaceState(window.history.state, '', PATHS[to]); } catch { /* ignore */ }
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const id = to === 'login' ? 'cs-login-email' : 'cs-reg-name';
    setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }), 450);
  };

  const backToHero = () => {
    setView('hero');
    try { window.history.replaceState(window.history.state, '', '/'); } catch { /* ignore */ }
  };

  // top navigation
  const [active, setActive] = useState('Home');
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const goNav = (item) => {
    setMenuOpen(false);
    setActive(item.label);
    if (item.id === 'top') { backToHero(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (item.id === 'problems') openAuth('login'); // problems need an account
    else scrollToId(item.id);
  };

  // demo card <- login/register card
  const watchDemo = () => {
    backToHero();
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const loginPanel = tab === 'login' ? 'cs-panel' : 'cs-panel off left';
  const regPanel = tab === 'reg' ? 'cs-panel' : 'cs-panel off right';

  const navItems = NAV.map((item) => (
    <button
      key={item.label}
      type="button"
      className="cs-nav-link"
      aria-current={active === item.label ? 'page' : undefined}
      onClick={() => goNav(item)}
    >
      {item.label}
    </button>
  ));

  return (
    <div className="cs-landing">
      <header className="cs-header">
        <div className="cs-bar">
          <button type="button" className="cs-logo" onClick={() => goNav(NAV[0])} aria-label="CodeSpace home">
            <Code2 size={22} strokeWidth={1.75} aria-hidden="true" />
            <span>Code<span className="cs-logo-acc">Space</span></span>
          </button>

          <nav className="cs-nav" aria-label="Main">{navItems}</nav>

          <div className="cs-bar-right">
            <ThemeToggle className="cs-icon-btn" />
            <span className="cs-sep" aria-hidden="true" />
            <button
              type="button"
              className="cs-pill"
              onClick={() => (view === 'hero' ? openAuth('login') : go(tab === 'login' ? 'reg' : 'login'))}
            >
              {view === 'auth' && tab === 'login' ? 'Register' : 'Sign in'}
            </button>
            <button
              type="button"
              className="cs-icon-btn cs-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && <nav className="cs-bar cs-nav-m" aria-label="Main">{navItems}</nav>}
      </header>

      <section className="cs-hero">
        <div className="cs-wrap">
          <main className="cs-main">
            <section>
              <h1 className="cs-h1">
                Your Coding Journey<br />
                <span className="cs-gold">Starts</span> Here.
              </h1>
              <p className="cs-tag">Sharpen your skills, solve real problems, and build something amazing.</p>
              <div className="cs-cta">
                <button type="button" className="cs-btn" onClick={() => openAuth('login')}>
                  Start exploring <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button type="button" className="cs-btn cs-btn-outline" onClick={watchDemo}>
                  <Play size={14} fill="currentColor" aria-hidden="true" /> Watch demo
                </button>
              </div>
            </section>

            <div className="cs-stage" ref={stageRef}>
              <section className={`cs-demo${view === 'hero' ? '' : ' off'}`} aria-label="Product preview" aria-hidden={view !== 'hero'}>
                <div className="cs-demo-bar" aria-hidden="true"><i /><i /><i /></div>
                <img src="/demo.gif" width="720" height="450" alt="CodeSpace demo: solving a problem in practice mode, then switching to compiler mode and running code" />
                <div className="cs-demo-cap">
                  <span><b>Practice mode</b> for problems with tests</span>
                  <span><b>Compiler mode</b> to just run code</span>
                </div>
              </section>

              <section className={`cs-card${view === 'auth' ? '' : ' off'}`} aria-label="Account" aria-hidden={view !== 'auth'}>
            <div className="cs-tabs" role="tablist">
              <button
                type="button" role="tab" id="cs-t-login" className="cs-tab"
                aria-selected={tab === 'login'} aria-controls="cs-p-login"
                onClick={() => go('login')}
              >Login</button>
              <button
                type="button" role="tab" id="cs-t-reg" className="cs-tab"
                aria-selected={tab === 'reg'} aria-controls="cs-p-reg"
                onClick={() => go('reg')}
              >Register</button>
              <span className="cs-ink" style={{ transform: tab === 'reg' ? 'translateX(100%)' : 'translateX(0)' }} />
            </div>

            <div className="cs-panels">
              {/* LOGIN */}
              <form
                className={loginPanel} id="cs-p-login" role="tabpanel" aria-labelledby="cs-t-login"
                noValidate onSubmit={loginForm.handleSubmit(submit(loginUser))}
              >
                <h2 className="cs-h2">Welcome back!</h2>
                <p className="cs-sub">Continue your coding journey</p>

                {tab === 'login' && serverError && <p className="cs-server-err" role="alert">{serverError}</p>}

                <TextField
                  id="cs-login-email" icon={<Mail className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />} type="email" placeholder="Email address"
                  label="Email address" autoComplete="email"
                  error={loginForm.formState.errors.emailId}
                  registerProps={loginForm.register('emailId')}
                />
                <PasswordField
                  id="cs-login-password" placeholder="Password" autoComplete="current-password"
                  error={loginForm.formState.errors.password}
                  registerProps={loginForm.register('password')}
                />
                <SubmitButton busy={busy && tab === 'login'}>Login</SubmitButton>

                <div className="cs-or">or</div>
                <p className="cs-alt">
                  Don't have an account?{' '}
                  <button type="button" className="cs-linkbtn cs-underline" onClick={() => go('reg')}>Create one</button>
                </p>
              </form>

              {/* REGISTER */}
              <form
                className={regPanel} id="cs-p-reg" role="tabpanel" aria-labelledby="cs-t-reg"
                noValidate onSubmit={signupForm.handleSubmit(submit(registerUser))}
              >
                <h2 className="cs-h2">Create your account</h2>
                <p className="cs-sub">Start your coding journey</p>

                {tab === 'reg' && serverError && <p className="cs-server-err" role="alert">{serverError}</p>}

                <TextField
                  id="cs-reg-name" icon={<User className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />} type="text" placeholder="Full name"
                  label="Full name" autoComplete="name"
                  error={signupForm.formState.errors.firstName}
                  registerProps={signupForm.register('firstName')}
                />
                <TextField
                  id="cs-reg-email" icon={<Mail className="cs-i" size={18} strokeWidth={1.8} aria-hidden="true" />} type="email" placeholder="Email address"
                  label="Email address" autoComplete="email"
                  error={signupForm.formState.errors.emailId}
                  registerProps={signupForm.register('emailId')}
                />
                <PasswordField
                  id="cs-reg-password" placeholder="Password" autoComplete="new-password"
                  error={signupForm.formState.errors.password}
                  registerProps={signupForm.register('password')}
                />
                <SubmitButton busy={busy && tab === 'reg'}>Register</SubmitButton>

                <div className="cs-or">or</div>
                <p className="cs-alt">
                  Already have an account?{' '}
                  <button type="button" className="cs-linkbtn cs-underline" onClick={() => go('login')}>Login</button>
                </p>
              </form>
            </div>
          </section>
            </div>
          </main>
        </div>
      </section>

      <section id="explore" className="cs-sec">
        <div className="cs-sec-in">
          <h2 className="cs-sec-h">What you can do here</h2>
          <div className="cs-feats">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="learn" className="cs-sec cs-sec-alt">
        <div className="cs-sec-in">
          <h2 className="cs-sec-h">Learn by solving</h2>
          <p className="cs-sec-p">
            Start with an easy problem, write a solution and run it. When a problem has a video
            editorial, watch it after your attempt to compare approaches, then move on to medium and hard.
          </p>
          <button type="button" className="cs-btn cs-btn-outline" onClick={() => openAuth('login')}>Browse problems</button>
        </div>
      </section>

      <section id="about" className="cs-sec">
        <div className="cs-sec-in">
          <h2 className="cs-sec-h">About CodeSpace</h2>
          <p className="cs-sec-p">
            CodeSpace is a place to practice coding problems, with an editor, test runner,
            live rooms and AI help in one tab.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Landing;
