import React from 'react';

interface EditableCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
  isEditing: boolean;
  isSaving?: boolean;
}

export const EditableCard: React.FC<EditableCardProps> = ({
  title,
  icon,
  children,
  onEdit,
  onSave,
  onCancel,
  isEditing,
  isSaving = false
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-lg transition-all duration-300 hover:shadow-xl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="text-3xl">{icon}</div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
        </div>
        
        {/* Edit/Save Buttons */}
        <div className="flex gap-2">
          {isEditing ? (
            <>
              {onCancel && (
                <button
                  onClick={onCancel}
                  disabled={isSaving}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg transition-all duration-200 disabled:opacity-50 flex items-center gap-2"
                >
                  <span>✕</span>
                  Cancel
                </button>
              )}
              {onSave && (
                <button
                  onClick={onSave}
                  disabled={isSaving}
                  className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 flex items-center gap-2 shadow-lg"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <span>💾</span>
                      Save
                    </>
                  )}
                </button>
              )}
            </>
          ) : (
            onEdit && (
              <button
                onClick={onEdit}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg transition-all duration-200 flex items-center gap-2 group"
              >
                <span className="group-hover:scale-110 transition-transform">✏️</span>
                Edit
              </button>
            )
          )}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
};
