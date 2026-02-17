import React, { useState, useEffect } from 'react';
import { studyPlanApi, type StudyPlan } from '../../../api/studyPlanApi';
import { GenerateStudyPlanModal } from '../../../components/GenerateStudyPlanModal';
import { StudyPlanCard } from '../../../components/StudyPlanCard';
import AlertModal from '../../../components/AlertModal';
import ConfirmationModal from '../../../components/ConfirmationModal';

export const StudyPlanPage: React.FC = () => {
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [activeStudyPlan, setActiveStudyPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [view, setView] = useState<'active' | 'all'>('active');
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean; planId: string | null }>({
    isOpen: false,
    planId: null
  });

  const fetchStudyPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (view === 'active') {
        const response = await studyPlanApi.getActiveStudyPlan();
        setActiveStudyPlan(response.studyPlan);
      } else {
        const response = await studyPlanApi.getStudyPlans();
        setStudyPlans(response.studyPlans);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load study plans');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudyPlans();
  }, [view]);

  const handleArchive = async (id: string) => {
    setConfirmModal({ isOpen: true, planId: id });
  };

  const confirmArchive = async () => {
    if (!confirmModal.planId) return;

    try {
      await studyPlanApi.archiveStudyPlan(confirmModal.planId);
      fetchStudyPlans();
      setConfirmModal({ isOpen: false, planId: null });
    } catch (err: any) {
      setAlertModal({
        isOpen: true,
        message: err.response?.data?.message || 'Failed to archive study plan',
        type: 'error'
      });
      setConfirmModal({ isOpen: false, planId: null });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">AI Study Planner</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Personalized study schedules powered by AI</p>
        </div>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white rounded-xl flex items-center gap-2 transition-all font-bold shadow-lg shadow-emerald-500/25"
        >
          <span>🤖</span>
          Generate New Plan
        </button>
      </div>

      {/* View Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setView('active')}
          className={`px-4 py-2 rounded-xl transition-all font-bold ${
            view === 'active' 
              ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/25' 
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          Active Plan
        </button>
        <button
          onClick={() => setView('all')}
          className={`px-4 py-2 rounded-xl transition-all font-bold ${
            view === 'all' 
              ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/25' 
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          All Plans
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          <p className="mt-4 text-slate-600 dark:text-slate-400">Loading study plans...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Active Plan View */}
      {!loading && !error && view === 'active' && (
        <>
          {activeStudyPlan ? (
            <StudyPlanCard 
              studyPlan={activeStudyPlan} 
              onArchive={() => handleArchive(activeStudyPlan.id)}
            />
          ) : (
            <div className="text-center py-12 bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-emerald-900/20 dark:to-cyan-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
              <div className="text-6xl mb-4">📚</div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">No Active Study Plan</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">Generate an AI-powered study plan to get started</p>
              <button
                onClick={() => setShowGenerateModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white rounded-xl transition-all font-bold shadow-lg shadow-emerald-500/25"
              >
                Generate Study Plan
              </button>
            </div>
          )}
        </>
      )}

      {/* All Plans View */}
      {!loading && !error && view === 'all' && (
        <>
          {studyPlans.length > 0 ? (
            <div className="space-y-6">
              {studyPlans.map((plan) => (
                <StudyPlanCard 
                  key={plan.id} 
                  studyPlan={plan}
                  onArchive={plan.status === 'active' ? () => handleArchive(plan.id) : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-emerald-900/20 dark:to-cyan-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
              <div className="text-6xl mb-4">📚</div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">No Study Plans Yet</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">Create your first AI-powered study plan</p>
              <button
                onClick={() => setShowGenerateModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white rounded-xl transition-all font-bold shadow-lg shadow-emerald-500/25"
              >
                Generate Study Plan
              </button>
            </div>
          )}
        </>
      )}

      {/* Generate Modal */}
      <GenerateStudyPlanModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        onSuccess={fetchStudyPlans}
      />

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, planId: null })}
        onConfirm={confirmArchive}
        title="Archive Study Plan"
        message="Are you sure you want to archive this study plan? You can still view it in the 'All Plans' section."
        confirmText="Archive"
        cancelText="Cancel"
      />
    </div>
  );
};
