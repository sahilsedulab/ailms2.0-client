import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studyPlanApi, type StudyPlan } from '../api/studyPlanApi';

export const StudyPlanWidget: React.FC = () => {
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActiveStudyPlan = async () => {
      try {
        const response = await studyPlanApi.getActiveStudyPlan();
        setStudyPlan(response.studyPlan);
      } catch (error) {
        console.error('Failed to fetch active study plan:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchActiveStudyPlan();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
          <div className="h-3 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!studyPlan) {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg shadow-md p-6 border border-blue-100">
        <div className="flex items-start gap-4">
          <div className="text-4xl">📚</div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Study Planner</h3>
            <p className="text-sm text-gray-600 mb-4">
              Get a personalized study schedule powered by AI
            </p>
            <Link
              to="/dashboard/study-plan"
              className="inline-block px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
            >
              Generate Study Plan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Get today's schedule
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todaySchedule = studyPlan.dailySchedule.find(d => d.day === today);
  const nextSession = todaySchedule?.sessions?.[0] || todaySchedule?.subjects?.[0];

  // Calculate progress
  const startDate = new Date(studyPlan.startDate);
  const endDate = new Date(studyPlan.endDate);
  const now = new Date();
  const totalDuration = endDate.getTime() - startDate.getTime();
  const elapsed = now.getTime() - startDate.getTime();
  const progress = Math.min(Math.max((elapsed / totalDuration) * 100, 0), 100);

  return (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">📚 Active Study Plan</h3>
          <p className="text-sm text-gray-600">{studyPlan.planName}</p>
        </div>
        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
          {studyPlan.difficulty.toUpperCase()}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-600 mb-1">
          <span>Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Today's Next Session */}
      {nextSession && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <p className="text-xs text-blue-600 font-medium mb-1">Next Session Today</p>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-900">
              {'time' in nextSession ? nextSession.time : nextSession.timeSlot}
            </span>
            <span className="text-sm text-gray-600">•</span>
            <span className="text-sm text-gray-900">
              {'subject' in nextSession ? nextSession.subject : nextSession.subjectName}
            </span>
          </div>
          <p className="text-xs text-gray-600 mt-1">
            {'activity' in nextSession ? nextSession.activity : nextSession.topics?.join(', ')}
          </p>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-gray-50 p-2 rounded text-center">
          <p className="text-xs text-gray-600">Subjects</p>
          <p className="text-lg font-semibold text-gray-900">{studyPlan.subjects.length}</p>
        </div>
        <div className="bg-gray-50 p-2 rounded text-center">
          <p className="text-xs text-gray-600">Weeks</p>
          <p className="text-lg font-semibold text-gray-900">{studyPlan.totalWeeks}</p>
        </div>
        <div className="bg-gray-50 p-2 rounded text-center">
          <p className="text-xs text-gray-600">Days Left</p>
          <p className="text-lg font-semibold text-gray-900">
            {Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))}
          </p>
        </div>
      </div>

      {/* View Full Plan Link */}
      <Link
        to="/dashboard/study-plan"
        className="block text-center text-sm text-blue-600 hover:text-blue-700 font-medium"
      >
        View Full Study Plan →
      </Link>
    </div>
  );
};
