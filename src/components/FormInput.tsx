import { useTheme } from '../contexts/ThemeContext';
import ValidationError from './ValidationError';

interface FormInputProps {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: (e: React.FocusEvent<HTMLInputElement>) => void;
  error?: string;
  touched?: boolean;
  placeholder?: string;
  icon?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  pattern?: string;
}

const FormInput = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  touched = false,
  placeholder,
  icon,
  required = false,
  disabled = false,
  pattern
}: FormInputProps) => {
  const { isDarkMode } = useTheme();
  const hasError = error && touched;

  return (
    <div className="relative">
      <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
        {icon && <span className="w-5 h-5 text-pink-400">{icon}</span>}
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        pattern={pattern}
        disabled={disabled}
        className={`w-full px-4 py-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium ${
          hasError
            ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
            : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white placeholder-gray-500 disabled:opacity-50' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 placeholder-gray-500 disabled:opacity-50'
        }`}
      />
      <ValidationError message={error || null} show={touched} />
    </div>
  );
};

export default FormInput;
