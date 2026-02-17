import React from 'react';

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string | number | React.ReactNode;
  iconBg?: string;
}

export const InfoRow: React.FC<InfoRowProps> = ({
  icon,
  label,
  value,
  iconBg = 'bg-purple-500/20'
}) => {
  return (
    <div className="flex items-start gap-4 group">
      <div className={`${iconBg} p-3 rounded-xl flex-shrink-0 group-hover:scale-110 transition-transform duration-200`}>
        <div className="text-xl">{icon}</div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
        <p className="text-gray-900 dark:text-white font-medium break-words">{value || 'Not set'}</p>
      </div>
    </div>
  );
};
