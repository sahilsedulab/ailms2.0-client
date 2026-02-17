import React from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger'
}) => {
  if (!isOpen) return null;

  const getTypeStyles = () => {
    switch (type) {
      case 'danger':
        return {
          iconBg: 'from-red-500 to-red-600',
          icon: (
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          ),
          title: title || 'Confirm Action',
          confirmBg: 'bg-gray-200 dark:bg-gradient-to-r dark:from-red-600 dark:to-red-700 hover:bg-gray-300 dark:hover:from-red-700 dark:hover:to-red-800',
          confirmText: 'text-gray-800 dark:text-white'
        };
      case 'warning':
        return {
          iconBg: 'from-yellow-500 to-orange-500',
          icon: (
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          title: title || 'Warning',
          confirmBg: 'bg-gray-200 dark:bg-gradient-to-r dark:from-yellow-600 dark:to-orange-600 hover:bg-gray-300 dark:hover:from-yellow-700 dark:hover:to-orange-700',
          confirmText: 'text-gray-800 dark:text-white'
        };
      default:
        return {
          iconBg: 'from-blue-500 to-cyan-500',
          icon: (
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          title: title || 'Confirm',
          confirmBg: 'bg-gray-200 dark:bg-gradient-to-r dark:from-blue-600 dark:to-cyan-600 hover:bg-gray-300 dark:hover:from-blue-700 dark:hover:to-cyan-700',
          confirmText: 'text-gray-800 dark:text-white'
        };
    }
  };

  const typeStyles = getTypeStyles();

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 border border-gray-200 dark:border-gray-700 max-w-md w-full mx-4 animate-scale-in shadow-2xl">
        <div className="text-center mb-6">
          <div className={`w-16 h-16 bg-gradient-to-r ${typeStyles.iconBg} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
            {typeStyles.icon}
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">{typeStyles.title}</h2>
          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{message}</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-300 hover:scale-105"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 px-6 py-3 ${typeStyles.confirmBg} ${typeStyles.confirmText} rounded-xl font-semibold transition-all duration-300 hover:scale-105 shadow-lg`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
