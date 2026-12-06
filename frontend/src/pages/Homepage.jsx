import { useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Code2, Search, X } from 'lucide-react';
import axiosClient from '../utils/axiosClient';
import { logoutUser } from '../authSlice';
import ModeSwitch from '../components/ModeSwitch';
import ThemeToggle from '../components/ThemeToggle';

const TOPICS = [
  { value: 'array', label: 'Array' },
  { value: 'linkedList', label: 'Linked List' },
  { value: 'graph', label: 'Graph' },
  { value: 'dp', label: 'DP' },
];
const topicLabel = (v) => TOPICS.find((t) => t.value === v)?.label || v;

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];
const diffLabel = (v) => DIFFICULTIES.find((d) => d.value === String(v).toLowerCase())?.label || v;
const diffClass = (v) => `pb pb-${String(v).toLowerCase()}`;

const STATUS = [
  { value: 'all', label: 'All' },
  { value: 'solved', label: 'Solved' },
  { value: 'unsolved', label: 'Unsolved' },
];

const PAGE_SIZE = 10; // problems per page

// 1 … 4 5 6 … 12 style page list
const pageList = (cur, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out = [1];
  const from = Math.max(2, cur - 1);
  const to = Math.min(total - 1, cur + 1);
  if (from > 2) out.push('…');
  for (let i = from; i <= to; i++) out.push(i);
  if (to < total - 1) out.push('…');
  out.push(total);
  return out;
};

const GRID = 'grid grid-cols-[1.4rem_2.2rem_minmax(0,1fr)_1.1rem] sm:grid-cols-[1.4rem_2.4rem_minmax(0,1fr)_8rem_7rem_1.1rem] items-center gap-x-3 sm:gap-x-4';

function FilterSelect({ value, onChange, children, label }) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 cursor-pointer appearance-none rounded-full border border-base-300 bg-base-100 pl-4 pr-9 text-[0.85rem] font-semibold text-base-content outline-none transition hover:bg-base-200 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/20"
      >
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/70" />
    </div>
  );
}

function Homepage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [problems, setProblems] = useState([]);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ difficulty: 'all', tag: 'all', status: 'all' });

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const { data } = await axiosClient.get('/problem/getAllProblem');
        setProblems(data);
      } catch (error) {
        console.error('Error fetching problems:', error);
      }
    };

    const fetchSolvedProblems = async () => {
      try {
        const { data } = await axiosClient.get('/problem/problemSolvedByUser');
        setSolvedProblems(data);
      } catch (error) {
        console.error('Error fetching solved problems:', error);
      }
    };

    fetchProblems();
    if (user) fetchSolvedProblems();
  }, [user]);

  const handleLogout = () => {
    dispatch(logoutUser());
    setSolvedProblems([]); // Clear solved problems on logout
  };

  const solvedIds = useMemo(() => new Set(solvedProblems.map((p) => p._id)), [solvedProblems]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems
      .map((problem, i) => ({ problem, number: i + 1 }))
      .filter(({ problem }) => {
        const solved = solvedIds.has(problem._id);
        if (filters.status === 'solved' && !solved) return false;
        if (filters.status === 'unsolved' && solved) return false;
        if (filters.difficulty !== 'all' && String(problem.difficulty).toLowerCase() !== filters.difficulty) return false;
        if (filters.tag !== 'all' && problem.tags !== filters.tag) return false;
        if (q && !(`${problem.title} ${topicLabel(problem.tags)}`.toLowerCase().includes(q))) return false;
        return true;
      });
  }, [problems, solvedIds, filters, query]);

  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const goPage = (n) => {
    setPage(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // any change to the search or filters goes back to page 1
  const setFilter = (key) => (value) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  };

  return (
    <div className="min-h-screen">
      {/* Navigation Bar */}
      <nav className="navbar sticky top-0 z-30 h-14 min-h-14 px-4 sm:px-8">
        <div className="flex-1">
          <NavLink to="/" className="inline-flex items-center gap-2 text-[1.15rem] font-extrabold tracking-tight">
            <Code2 size={22} strokeWidth={2.2} className="text-primary" aria-hidden="true" />
            <span>Code<span className="text-primary">Space</span></span>
          </NavLink>
        </div>
        <div className="flex-none">
          <ModeSwitch />
        </div>
        <div className="flex flex-1 items-center justify-end gap-3">
          <ThemeToggle />
          <span className="hidden h-7 w-px bg-base-300 sm:block" aria-hidden="true" />
          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" className="rounded-full px-2 py-1 text-[0.88rem] font-semibold hover:bg-base-200">
              {user?.firstName}
            </div>
            <ul className="menu menu-sm dropdown-content z-40 mt-3 w-52 rounded-box p-2">
              <li><button onClick={handleLogout}>Logout</button></li>
              {user?.role === 'admin' && <li><NavLink to="/admin">Admin</NavLink></li>}
            </ul>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="mx-auto max-w-[1800px] px-5 pb-8 pt-6 sm:px-10">
        <h1 className="text-[1.9rem] font-extrabold leading-none tracking-tight">Problems</h1>
        <p className="text-navy mt-2 text-[0.95rem]">Sharpen your skills with curated problems.</p>

        {/* Search */}
        <div className="relative mt-5">
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base-content/55" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search problems by title or topic..."
            aria-label="Search problems"
            className="h-11 w-full rounded-full border border-base-300 bg-base-100 pl-11 pr-12 text-[0.92rem] outline-none transition placeholder:text-base-content/45 focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full hover:bg-base-200"
            >
              <X size={17} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {STATUS.map((s) => {
            const active = filters.status === s.value;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => setFilter('status')(s.value)}
                aria-pressed={active}
                className={`h-9 rounded-full border px-5 text-[0.85rem] font-semibold transition ${
                  active
                    ? 'border-primary bg-primary text-primary-content shadow-[0_8px_20px_-10px] shadow-primary'
                    : 'border-base-300 bg-base-100 hover:bg-base-200'
                }`}
              >
                {s.label}
              </button>
            );
          })}

          <FilterSelect label="Filter by topic" value={filters.tag} onChange={setFilter('tag')}>
            <option value="all">All Topics</option>
            {TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </FilterSelect>

          <FilterSelect label="Filter by difficulty" value={filters.difficulty} onChange={setFilter('difficulty')}>
            <option value="all">All Difficulties</option>
            {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </FilterSelect>

          <div className="ml-auto flex items-center gap-5">
            <span className="inline-flex h-9 items-center gap-2 rounded-full bg-primary/10 px-4 text-[0.85rem] font-semibold">
              <span className="grid h-4 w-4 place-items-center rounded-full bg-primary text-primary-content"><Check size={11} strokeWidth={3.2} aria-hidden="true" /></span>
              {solvedProblems.length} / {problems.length} solved
            </span>
            <span className="text-navy text-[0.85rem] font-medium">{rows.length} of {problems.length} shown</span>
          </div>
        </div>

        {/* Table */}
        <div className="mt-4">
          <div className={`${GRID} border-b border-base-300 px-1 pb-2 text-[0.72rem] font-semibold uppercase tracking-wide text-base-content/55`}>
            <span className="col-span-3 sm:col-span-3">Problem</span>
            <span className="hidden sm:block">Topic</span>
            <span className="hidden sm:block">Difficulty</span>
            <span />
          </div>

          {pageRows.map(({ problem, number }) => {
            const solved = solvedIds.has(problem._id);
            return (
              <NavLink
                key={problem._id}
                to={`/problem/${problem._id}`}
                className={`${GRID} group border-b border-base-300 px-1 py-[0.5rem] transition-colors hover:bg-primary/[0.06] focus-visible:bg-primary/[0.06] focus-visible:outline-none`}
              >
                <span className="grid place-items-center" aria-label={solved ? 'Solved' : undefined}>
                  {solved && (
                    <span className="grid h-[1.1rem] w-[1.1rem] place-items-center rounded-full bg-success text-success-content">
                      <Check size={12} strokeWidth={3.2} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="text-[0.88rem] font-medium tabular-nums">{String(number).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.93rem] font-medium">{problem.title}</span>
                  <span className="mt-0.5 flex items-center gap-2 sm:hidden">
                    <span className="text-sm text-base-content/60">{topicLabel(problem.tags)}</span>
                    <span className={diffClass(problem.difficulty)}>{diffLabel(problem.difficulty)}</span>
                  </span>
                </span>
                <span className="hidden text-[0.88rem] sm:block">{topicLabel(problem.tags)}</span>
                <span className="hidden sm:block">
                  <span className={diffClass(problem.difficulty)}>{diffLabel(problem.difficulty)}</span>
                </span>
                <ChevronRight size={17} className="text-base-content/70 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </NavLink>
            );
          })}

          {rows.length > PAGE_SIZE && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-[0.8rem] text-base-content/60">
                Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, rows.length)} of {rows.length}
              </span>
              <nav className="flex items-center gap-1.5" aria-label="Pagination">
                <button
                  type="button"
                  onClick={() => goPage(current - 1)}
                  disabled={current === 1}
                  aria-label="Previous page"
                  className="grid h-8 w-8 place-items-center rounded-full border border-base-300 transition hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <ChevronLeft size={15} />
                </button>
                {pageList(current, totalPages).map((n, i) =>
                  n === '…' ? (
                    <span key={`gap-${i}`} className="px-1 text-base-content/50">…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      onClick={() => goPage(n)}
                      aria-current={n === current ? 'page' : undefined}
                      className={`h-8 min-w-8 rounded-full px-2.5 text-[0.82rem] font-semibold transition ${
                        n === current
                          ? 'bg-primary text-primary-content shadow-[0_8px_20px_-10px] shadow-primary'
                          : 'border border-base-300 hover:bg-base-200'
                      }`}
                    >
                      {n}
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => goPage(current + 1)}
                  disabled={current === totalPages}
                  aria-label="Next page"
                  className="grid h-8 w-8 place-items-center rounded-full border border-base-300 transition hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <ChevronRight size={15} />
                </button>
              </nav>
            </div>
          )}

          {rows.length === 0 && (
            <p className="py-14 text-center text-base-content/60">
              {problems.length === 0 ? 'Loading problems…' : 'No problems match your filters.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Homepage;