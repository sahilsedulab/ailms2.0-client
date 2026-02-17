import React from 'react';

interface StatusFilterProps {
  value: 'all' | 'active' | 'inactive';
  onChange: (value: 'all' | 'active' | 'inactive') => void;
  activeCount?: number;
  inactiveCount?: number;
  totalCount?: number;
}

const StatusFilter: React.FC<StatusFilterProps> = ({
  value,
  onChange,
  activeCount,
  inactiveCount,
  totalCount
}) => {
  const filters = [
    { value: 'all' as const, label: 'All', count: totalCount },
    { value: 'active' as const, label: 'Active', count: activeCount },
    { value: 'inactive' as const, label: 'Inactive', count: inactiveCount }
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {filters.map((filter) => (
        <button
          key={filter.value}
          onClick={() => onChange(filter.value)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            value === filter.value
              ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg'
              : 'bg-white/5 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-white/10 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
          }`}
        >
          {filter.label}
          {filter.count !== undefined && (
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              value === filter.value
                ? 'bg-white/20'
                : 'bg-gray-200 dark:bg-gray-700'
            }`}>
              {filter.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};

export default StatusFilter;
