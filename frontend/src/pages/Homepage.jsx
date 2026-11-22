import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import axiosClient from '../utils/axiosClient';
import { logoutUser } from '../authSlice';
import ModeSwitch from '../components/ModeSwitch';
import ThemeToggle from '../components/ThemeToggle';

/*
  What this page does: shows the problem list as a table-style page — big heading, pill search box,
  topic pills, Solved/Unsolved pills, a difficulty dropdown, then one row per problem.
  Data comes from: GET /problem/getAllProblem (all problems) and GET /problem/problemSolvedByUser
  (which ones this user solved). Clicking a row opens /problem/:id (ProblemPage.jsx).
*/

const TOPICS = [
  { value: 'all', label: 'All Topics' },
  { value: 'array', label: 'Array' },
  { value: 'linkedList', label: 'Linked List' },
  { value: 'graph', label: 'Graph' },
  { value: 'dp', label: 'DP' },
];
const PAGE_SIZE = 10;
// Page buttons to show: always the first and last page plus a window of 3 around the current page,
// with "..." where pages are skipped. 6 pages on page 1 -> 1 2 3 ... 6, on page 4 -> 1 ... 3 4 5 6.
const pageList = (current, total) => {
  const start = Math.max(1, Math.min(current - 1, total - 2));
  const shown = new Set([1, total]);
  for (let n = start; n <= Math.min(total, start + 2); n++) shown.add(n);
  const sorted = [...shown].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push('...');
    out.push(n);
  });
  return out;
};
const topicLabel = (tag) => TOPICS.find((t) => t.value === tag)?.label ?? tag;

// One-line summary under each title: the first line of the description.
const summary = (description = '') => description.split('\n')[0].trim();

const pill = (active) =>
  `rounded-full border px-5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
    active
      ? 'border-primary bg-primary text-primary-content'
      : 'border-base-300 bg-base-100 text-base-content hover:border-base-content/40'
  }`;

const difficultyStyle = (difficulty) => {
  switch (difficulty.toLowerCase()) {
    case 'easy': return 'border-success/25 bg-success/15 text-success';
    case 'medium': return 'border-warning/30 bg-warning/15 text-warning';
    case 'hard': return 'border-error/30 bg-error/15 text-error';
    default: return 'border-base-300 bg-base-200 text-base-content';
  }
};

// Same column layout for the header row and every problem row so they line up.
const COLS = 'grid grid-cols-[3rem_1fr_auto_1.25rem] sm:grid-cols-[3rem_1fr_9rem_7rem_1.25rem] items-center gap-x-4';

function Homepage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [problems, setProblems] = useState([]);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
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
    setSolvedProblems([]);
  };

  const isSolved = (problem) => solvedProblems.some((sp) => sp._id === problem._id);

  // Keep each problem's number from the full list, so "07" stays "07" while filtering.
  const numbered = problems.map((problem, i) => ({ problem, number: i + 1 }));

  const q = search.trim().toLowerCase();
  const visible = numbered.filter(({ problem }) => {
    const difficultyMatch = filters.difficulty === 'all' || problem.difficulty === filters.difficulty;
    const tagMatch = filters.tag === 'all' || problem.tags === filters.tag;
    const solved = isSolved(problem);
    const statusMatch = filters.status === 'all' || (filters.status === 'solved' ? solved : !solved);
    const searchMatch =
      !q ||
      problem.title.toLowerCase().includes(q) ||
      problem.tags.toLowerCase().includes(q) ||
      topicLabel(problem.tags).toLowerCase().includes(q);
    return difficultyMatch && tagMatch && statusMatch && searchMatch;
  });

  // Pagination: 10 rows per page. Go back to page 1 whenever the search or any filter changes.
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [search, filters]);

  const isFiltered =
    search !== '' || filters.difficulty !== 'all' || filters.tag !== 'all' || filters.status !== 'all';
  const resetFilters = () => {
    setSearch('');
    setFilters({ difficulty: 'all', tag: 'all', status: 'all' });
  };

  return (
    <div className="min-h-screen">
      {/* Navigation Bar */}
      <nav className="navbar sticky top-0 z-30 px-4 sm:px-8">
        <div className="flex-1">
          <NavLink to="/" className="text-xl font-extrabold tracking-tight">Code<span className="text-accent">Space</span></NavLink>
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
              {user?.role == 'admin' && <li><NavLink to="/admin">Admin</NavLink></li>}
            </ul>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1600px] px-6 pb-16 pt-12 sm:px-12">
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl">Problems</h1>
        <p className="mt-3 text-lg text-base-content/70">Sharpen your skills with curated problems.</p>

        {/* Search */}
        <label className="mt-8 flex h-12 w-full max-w-3xl items-center gap-3 rounded-full border border-base-300 bg-base-100 px-5 focus-within:border-base-content focus-within:ring-4 focus-within:ring-primary/40">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="text"
            className="w-full bg-transparent text-base outline-none placeholder:text-base-content/50"
            placeholder="Search problems by title or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        {/* One row: Solved view + topic + difficulty */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {[['all', 'All'], ['solved', 'Solved'], ['unsolved', 'Unsolved']].map(([value, label]) => (
            <button key={value} className={pill(filters.status === value)} onClick={() => setFilters({ ...filters, status: value })}>
              {label}
            </button>
          ))}

          <select
            className="select h-10 w-auto rounded-full border-base-300 bg-base-100 px-5 text-sm font-medium"
            value={filters.tag}
            onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
          >
            {TOPICS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          <select
            className="select h-10 w-auto rounded-full border-base-300 bg-base-100 px-5 text-sm font-medium"
            value={filters.difficulty}
            onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          {isFiltered && (
            <button className="text-sm font-medium text-base-content/60 underline-offset-4 hover:text-base-content hover:underline" onClick={resetFilters}>
              Clear filters
            </button>
          )}
          <span className="ml-auto hidden text-sm text-base-content/60 sm:block">
            {visible.length} of {problems.length} shown
            {solvedProblems.length > 0 && ` · ${solvedProblems.length} solved`}
          </span>
        </div>

        {/* Problem table */}
        <div className="mt-8 border-t border-base-300">
          <div className={`${COLS} hidden border-b border-base-300 py-3 text-xs font-semibold uppercase tracking-wider text-base-content/60 sm:grid`}>
            <span className="col-span-2">Problem</span>
            <span>Topic</span>
            <span>Difficulty</span>
            <span />
          </div>

          {pageItems.map(({ problem, number }) => (
            <NavLink
              key={problem._id}
              to={`/problem/${problem._id}`}
              className={`${COLS} border-b border-base-300 py-4 transition-colors hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary`}
            >
              <span className="flex h-11 w-12 items-center justify-center rounded-xl bg-base-200 text-sm font-semibold text-accent">
                {String(number).padStart(2, '0')}
              </span>

              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{problem.title}</span>
                  {isSolved(problem) && (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0 text-success" viewBox="0 0 20 20" fill="currentColor" aria-label="Solved">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </span>
                <span className="block truncate text-sm text-base-content/60">{summary(problem.description)}</span>
              </span>

              <span className="hidden text-base-content/70 sm:block">{topicLabel(problem.tags)}</span>

              <span>
                <span className={`inline-block rounded-full border px-3 py-1 text-sm font-medium capitalize ${difficultyStyle(problem.difficulty)}`}>
                  {problem.difficulty}
                </span>
              </span>

              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-base-content/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </NavLink>
          ))}

          {visible.length === 0 && (
            <p className="py-12 text-center text-sm text-base-content/60">No problems match your filters.</p>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button className={pill(false)} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
              Previous
            </button>
            {pageList(currentPage, totalPages).map((n, i) =>
              n === '...' ? (
                <span key={`gap-${i}`} className="px-1 text-base-content/60">...</span>
              ) : (
                <button
                  key={n}
                  className={`${pill(n === currentPage)} min-w-10 px-3`}
                  onClick={() => setPage(n)}
                  aria-current={n === currentPage ? 'page' : undefined}
                >
                  {n}
                </button>
              )
            )}
            <button className={pill(false)} disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default Homepage;