import { Moon, Sun } from 'lucide-react';
import useTheme from '../hooks/useTheme';

// Sun/moon button that switches between the light and dark theme
function ThemeToggle({ className = 'btn btn-ghost btn-circle btn-sm' }) {
  const { isDark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className={className}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export default ThemeToggle;
