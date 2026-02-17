import React, { useState } from 'react';
import { studyPlanApi } from '../api/studyPlanApi';
import { AcademicInfoForm } from './AcademicInfoForm';

interface GenerateStudyPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const GenerateStudyPlanModal: React.FC<GenerateStudyPlanModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 90 days from now
    difficulty: 'moderate' as 'easy' | 'moderate' | 'intensive',
    studyHoursPerDay: 4
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAcademicForm, setShowAcademicForm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await studyPlanApi.generateStudyPlan(formData);
      onSuccess();
      onClose();
      setShowAcademicForm(false);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to generate study plan';
      
      // Check if error is specifically about incomplete profile (not just mentioning Year/Department)
      if (errorMessage.includes('profile is incomplete')) {
        setShowAcademicForm(true);
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAcademicInfoSuccess = () => {
    setShowAcademicForm(false);
    setError(null);
    // Retry generating the study plan
    handleSubmit(new Event('submit') as any);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700 shadow-2xl">
        {showAcademicForm ? (
          <AcademicInfoForm
            onSuccess={handleAcademicInfoSuccess}
            onCancel={() => {
              setShowAcademicForm(false);
              onClose();
            }}
          />
        ) : (
          <>
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Generate AI Study Plan</h2>
            
            {error && (
              <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Difficulty Level
            </label>
            <select
              value={formData.difficulty}
              onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="easy" className="bg-white dark:bg-gray-800">Easy - Relaxed pace</option>
              <option value="moderate" className="bg-white dark:bg-gray-800">Moderate - Balanced</option>
              <option value="intensive" className="bg-white dark:bg-gray-800">Intensive - Rigorous</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Study Hours Per Day
            </label>
            <input
              type="number"
              min="1"
              max="12"
              value={formData.studyHoursPerDay}
              onChange={(e) => setFormData({ ...formData, studyHoursPerDay: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Recommended: 3-6 hours</p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 transition-colors"
              disabled={loading}
            >
              {loading ? 'Generating...' : 'Generate Plan'}
            </button>
          </div>
        </form>

          {loading && (
            <div className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
              <p>🤖 AI is creating your personalized study plan...</p>
              <p className="text-xs mt-1">This may take 30-60 seconds</p>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
};
