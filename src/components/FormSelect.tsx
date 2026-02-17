import { useTheme } from '../contexts/ThemeContext';
import ValidationError from './ValidationError';

interface FormSelectProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onBlur: (e: React.FocusEvent<HTMLSelectElement>) => void;
  options: Array<{ value: string; label: string }>;
  error?: string;
  touched?: boolean;
  placeholder?: string;
  icon?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
}

const FormSelect = ({
  label,
  name,
  value,
  onChange,
  onBlur,
  options,
  error,
  touched = false,
  placeholder,
  icon,
  required = false,
  disabled = false
}: FormSelectProps) => {
  const { isDarkMode } = useTheme();
  const hasError = error && touched;

  return (
    <div className="relative">
      <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
        {icon && <span className="w-5 h-5 text-pink-400">{icon}</span>}
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>
      <select
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        className={`w-full px-4 py-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium appearance-none cursor-pointer ${
          hasError
            ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
            : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white disabled:opacity-50' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 disabled:opacity-50'
        }`}
      >
        <option value="">{placeholder || 'Select an option'}</option>
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg className={`absolute right-4 top-12 w-5 h-5 pointer-events-none ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
      <ValidationError message={error || null} show={touched} />
    </div>
  );
};

export default FormSelect;
