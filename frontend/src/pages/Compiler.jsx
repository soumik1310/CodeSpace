import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import Editor from '@monaco-editor/react';
import { Play, RotateCcw } from 'lucide-react';
import axiosClient from '../utils/axiosClient';
import { logoutUser } from '../authSlice';
import ModeSwitch from '../components/ModeSwitch';
import ThemeToggle from '../components/ThemeToggle';
import useTheme from '../hooks/useTheme';

// Code, language and input are remembered in the browser between visits
const STORE = {
  lang: 'cs.compiler.lang',
  codes: 'cs.compiler.codes',
  stdin: 'cs.compiler.stdin',
};

const readStore = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
};

const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage can be blocked (private mode) - the page still works */
  }
};

const readCodes = () => {
  try {
    const parsed = JSON.parse(readStore(STORE.codes, '{}'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

function Compiler() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [languages, setLanguages] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [langKey, setLangKey] = useState(() => readStore(STORE.lang, 'python'));
  const [codes, setCodes] = useState(readCodes);
  const [stdin, setStdin] = useState(() => readStore(STORE.stdin, ''));
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [runError, setRunError] = useState('');
  const { isDark } = useTheme();

  const runRef = useRef(null);

  const loadLanguages = useCallback(async () => {
    setLoadError('');
    try {
      const { data } = await axiosClient.get('/compiler/languages');
      setLanguages(data);
      setLangKey((current) => (data.some((l) => l.key === current) ? current : data[0]?.key));
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Could not load the compiler. Is the server running?');
    }
  }, []);

  useEffect(() => {
    loadLanguages();
  }, [loadLanguages]);

  useEffect(() => writeStore(STORE.lang, langKey), [langKey]);
  useEffect(() => writeStore(STORE.codes, JSON.stringify(codes)), [codes]);
  useEffect(() => writeStore(STORE.stdin, stdin), [stdin]);

  const lang = languages.find((l) => l.key === langKey);
  const code = codes[langKey] ?? lang?.template ?? '';

  const run = async () => {
    if (running || !lang) return;
    setRunning(true);
    setResult(null);
    setRunError('');
    try {
      const { data } = await axiosClient.post('/compiler/run', { language: langKey, code, stdin });
      setResult(data);
    } catch (err) {
      setRunError(err.response?.data?.message || 'Could not reach the code runner. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  // Monaco keeps the first callback it was given, so always call the latest run()
  useEffect(() => {
    runRef.current = run;
  });

  const handleMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.());
  };

  const handleReset = () => {
    if (!window.confirm(`Reset your ${lang?.label} code to the starter template?`)) return;
    setCodes((prev) => {
      const next = { ...prev };
      delete next[langKey];
      return next;
    });
  };

  const handleLogout = () => dispatch(logoutUser());

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {/* Navigation bar */}
      <nav className="navbar sticky top-0 z-30 px-4 sm:px-8">
        <div className="flex flex-1">
          <NavLink to="/" className="text-xl font-extrabold tracking-tight">
            Code<span className="text-accent">Space</span>
          </NavLink>
        </div>
        <div className="flex-none">
          <ModeSwitch />
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          <ThemeToggle />
          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" className="btn btn-ghost rounded-full border border-base-300 px-4">
              {user?.firstName}
            </div>
            <ul className="mt-3 p-2 menu menu-sm dropdown-content rounded-box w-52 z-40">
              <li><button onClick={handleLogout}>Logout</button></li>
              {user?.role === 'admin' && <li><NavLink to="/admin">Admin</NavLink></li>}
            </ul>
          </div>
        </div>
      </nav>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-base-300 px-4 py-2 sm:px-8">
        <select
          className="select select-sm w-40"
          value={langKey}
          onChange={(e) => {
            setLangKey(e.target.value);
            setResult(null);
            setRunError('');
          }}
          disabled={!languages.length}
          aria-label="Language"
        >
          {languages.map((l) => (
            <option key={l.key} value={l.key}>{l.label}</option>
          ))}
        </select>

        <button
          type="button"
          className="btn btn-ghost btn-sm rounded-full"
          onClick={handleReset}
          disabled={!lang}
          title="Reset to starter code"
        >
          <RotateCcw size={14} /> Reset
        </button>

        <div className="flex-1" />

        <span className="hidden text-xs text-base-content/50 sm:inline">Ctrl + Enter to run</span>
        <button
          type="button"
          className="btn btn-primary btn-sm rounded-full px-5"
          onClick={run}
          disabled={running || !lang}
        >
          {running ? <span className="loading loading-spinner loading-xs" /> : <Play size={14} />}
          {running ? 'Running' : 'Run'}
        </button>
      </div>

      {/* Workspace */}
      {loadError ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-error">{loadError}</p>
          <button type="button" className="btn btn-primary btn-sm rounded-full" onClick={loadLanguages}>
            Try again
          </button>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* Editor */}
          <div className="h-[55vh] min-h-0 lg:h-auto">
            {lang ? (
              <Editor
                height="100%"
                path={`compiler-${lang.key}`}
                language={lang.monaco}
                value={code}
                onChange={(value) => setCodes((prev) => ({ ...prev, [langKey]: value ?? '' }))}
                onMount={handleMount}
                theme={isDark ? 'codespace-dark' : 'codespace-light'}
                beforeMount={(monaco) => {
                  monaco.editor.defineTheme('codespace-light', {
                    base: 'vs',
                    inherit: true,
                    rules: [],
                    colors: {
                      'editor.background': '#ffffff',
                      'editorGutter.background': '#ffffff',
                      'editor.lineHighlightBackground': '#0a3cff14',
                      'editorLineNumber.foreground': '#9aa3b5',
                      'editorLineNumber.activeForeground': '#0d0f14',
                    },
                  });
                  monaco.editor.defineTheme('codespace-dark', {
                    base: 'vs-dark',
                    inherit: true,
                    rules: [],
                    colors: {
                      'editor.background': '#090b0f',
                      'editorGutter.background': '#090b0f',
                      'editor.lineHighlightBackground': '#4d6bff1f',
                      'editorLineNumber.foreground': '#5d6577',
                      'editorLineNumber.activeForeground': '#eef1f8',
                    },
                  });
                }}
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  padding: { top: 12 },
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-base-content/50">
                <span className="loading loading-spinner" />
              </div>
            )}
          </div>

          {/* Input + Output */}
          <div className="flex min-h-0 flex-col border-t border-base-300 lg:border-l lg:border-t-0">
            <div className="border-b border-base-300 p-4">
              <label htmlFor="compiler-stdin" className="mb-2 block text-xs font-bold uppercase tracking-wider text-base-content/50">
                Input
              </label>
              <textarea
                id="compiler-stdin"
                className="textarea h-28 w-full resize-none font-mono text-sm"
                placeholder="Optional - what your program reads from standard input"
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run();
                }}
              />
            </div>

            <div className="flex min-h-48 flex-1 flex-col overflow-hidden p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-base-content/50">Output</span>
                {result && (
                  <span className={`badge badge-sm badge-outline ${result.ok ? 'badge-success' : 'badge-error'}`}>
                    {result.ok ? 'Finished' : result.status}
                  </span>
                )}
              </div>

              <div
                className="min-h-0 flex-1 overflow-auto rounded-xl border border-base-300 bg-base-200 p-3 font-mono text-sm"
                aria-live="polite"
              >
                {running && (
                  <p className="flex items-center gap-2 text-base-content/60">
                    <span className="loading loading-spinner loading-xs" /> Running your code...
                  </p>
                )}

                {!running && runError && <p className="text-error">{runError}</p>}

                {!running && !runError && !result && (
                  <p className="text-base-content/50">Press Run to see the output here.</p>
                )}

                {!running && result && (
                  <>
                    {result.compileOutput && (
                      <pre className="mb-2 whitespace-pre-wrap break-words text-error">{result.compileOutput}</pre>
                    )}
                    {result.stdout && (
                      <pre className="whitespace-pre-wrap break-words">{result.stdout}</pre>
                    )}
                    {result.stderr && (
                      <pre className="mt-2 whitespace-pre-wrap break-words text-error">{result.stderr}</pre>
                    )}
                    {result.message && (
                      <pre className="mt-2 whitespace-pre-wrap break-words text-warning">{result.message}</pre>
                    )}
                    {result.ok && !result.stdout && !result.stderr && (
                      <p className="text-base-content/50">(no output)</p>
                    )}
                  </>
                )}
              </div>

              {!running && result && (result.time || result.memory) && (
                <p className="mt-2 text-xs text-base-content/50">
                  {result.time ? `${result.time}s` : ''}
                  {result.time && result.memory ? ' · ' : ''}
                  {result.memory ? `${(result.memory / 1024).toFixed(1)} MB` : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Compiler;