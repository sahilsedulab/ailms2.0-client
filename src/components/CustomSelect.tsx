import { useState, useRef, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';

interface Option {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string | undefined;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
}

const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  className = ""
}) => {
  const { isDarkMode } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(option => option.value === (value || ''));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`} ref={selectRef}>
      {/* Select Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-300 flex items-center justify-between ${
          isDarkMode 
            ? 'bg-white/10 border-white/20 text-white hover:bg-white/15' 
            : 'bg-black/5 border-black/20 text-black hover:bg-black/10'
        }`}
      >
        <span className={selectedOption ? (isDarkMode ? 'text-white' : 'text-black') : 'text-gray-400'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg 
          className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`absolute z-50 w-full mt-2 backdrop-blur-xl border rounded-xl shadow-2xl overflow-hidden animate-bounce-in ${
          isDarkMode 
            ? 'bg-gray-800/95 border-white/20' 
            : 'bg-white/95 border-black/20'
        }`}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option.value)}
              className={`w-full px-4 py-3 text-left transition-all duration-200 flex items-center gap-3 ${
                (value || '') === option.value 
                  ? 'bg-purple-600/20 text-purple-300 border-l-4 border-purple-500' 
                  : isDarkMode 
                    ? 'text-white hover:text-purple-300 hover:bg-white/10' 
                    : 'text-black hover:text-purple-600 hover:bg-black/10'
              }`}
            >
              {/* Icon based on gender */}
              <span className="text-lg">
                {option.value === 'male' && '👨'}
                {option.value === 'female' && '👩'}
                {option.value === 'other' && '🧑'}
                {option.value === 'prefer-not-to-say' && '🤐'}
                {option.value === '' && '❓'}
              </span>
              <span className="flex-1">{option.label}</span>
              {(value || '') === option.value && (
                <svg className="w-4 h-4 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomSelect;