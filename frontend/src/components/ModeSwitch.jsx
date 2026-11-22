import { NavLink, useLocation } from 'react-router';

// Practice | Compiler pill used in the navbar
function ModeSwitch() {
  const { pathname } = useLocation();
  const compiler = pathname.startsWith('/compiler');

  const item = (active) =>
    `relative z-10 px-4 py-1.5 text-center text-sm font-semibold transition-colors ${
      active ? 'text-primary-content' : 'text-base-content/60 hover:text-base-content'
    }`;

  return (
    <div
      role="navigation"
      aria-label="Mode"
      className="relative inline-grid grid-cols-2 rounded-full border border-base-300 bg-base-200 p-0.5"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-primary transition-transform duration-300 ${
          compiler ? 'translate-x-full' : ''
        }`}
      />
      <NavLink to="/" end className={item(!compiler)}>Practice</NavLink>
      <NavLink to="/compiler" className={item(compiler)}>Compiler</NavLink>
    </div>
  );
}

export default ModeSwitch;