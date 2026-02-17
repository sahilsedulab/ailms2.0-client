import { useTheme } from '../contexts/ThemeContext';

interface ValidationErrorProps {
  message: string | null;
  show?: boolean;
}

const ValidationError = ({ message, show = true }: ValidationErrorProps) => {
  const { isDarkMode } = useTheme();

  if (!message || !show) return null;

  return (
    <div className={`flex items-start gap-2 mt-1 px-3 py-2 rounded-lg ${isDarkMode ? 'bg-red-500/10 border border-red-500/30' : 'bg-red-50 border border-red-200'}`}>
      <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="text-xs text-red-600 dark:text-red-400">{message}</span>
    </div>
  );
};

export default ValidationError;
