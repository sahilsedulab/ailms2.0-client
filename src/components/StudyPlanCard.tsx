import React, { useState } from 'react';
import { Calendar, Clock, BookOpen, Target, Lightbulb, GraduationCap } from 'lucide-react';
import type { StudyPlan } from '../api/studyPlanApi';

interface StudyPlanCardProps {
  studyPlan: StudyPlan;
  onArchive?: () => void;
}

export const StudyPlanCard: React.FC<StudyPlanCardProps> = ({ studyPlan, onArchive }) => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'goals' | 'tips'>('schedule');

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300';
      case 'moderate': return 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300';
      case 'intensive': return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300';
      default: return 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-500 text-white';
      case 'completed': return 'bg-cyan-500 text-white';
      case 'archived': return 'bg-slate-400 text-white';
      default: return 'bg-slate-400 text-white';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
      {/* Header with Gradient */}
      <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 p-6">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h3 className="text-2xl font-black text-white tracking-tight">{studyPlan.planName}</h3>
            <p className="text-emerald-50 mt-1 text-sm">{studyPlan.description}</p>
          </div>
          <div className="flex gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getDifficultyColor(studyPlan.difficulty)}`}>
              {studyPlan.difficulty.toUpperCase()}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(studyPlan.status)}`}>
              {studyPlan.status.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Compact Stats Bar */}
        <div className="mt-4 flex items-center gap-6 bg-white/10 backdrop-blur-sm rounded-xl p-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-white" />
            <div>
              <p className="text-xs text-emerald-100">Duration</p>
              <p className="text-sm font-bold text-white">{studyPlan.totalWeeks} weeks</p>
            </div>
          </div>
          <div className="w-px h-8 bg-white/20" />
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-white" />
            <div>
              <p className="text-xs text-emerald-100">Subjects</p>
              <p className="text-sm font-bold text-white">{studyPlan.subjects.length}</p>
            </div>
          </div>
          <div className="w-px h-8 bg-white/20" />
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-white" />
            <div>
              <p className="text-xs text-emerald-100">Period</p>
              <p className="text-sm font-bold text-white">
                {new Date(studyPlan.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(studyPlan.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800">
        <h4 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-emerald-500" />
          Subjects
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {studyPlan.subjects.map((subject) => (
            <div key={subject.id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">{subject.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{subject.code}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">{subject.credits} credits</p>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{subject.hoursPerWeek}h/week</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 px-6">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`pb-3 px-4 transition-all font-bold text-sm ${
              activeTab === 'schedule' 
                ? 'border-b-2 border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Target className="w-4 h-4 inline mr-1" />
            Daily Schedule
          </button>
          <button
            onClick={() => setActiveTab('goals')}
            className={`pb-3 px-4 transition-all font-bold text-sm ${
              activeTab === 'goals' 
                ? 'border-b-2 border-cyan-500 text-cyan-600 dark:text-cyan-400' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <GraduationCap className="w-4 h-4 inline mr-1" />
            Weekly Goals
          </button>
          <button
            onClick={() => setActiveTab('tips')}
            className={`pb-3 px-4 transition-all font-bold text-sm ${
              activeTab === 'tips' 
                ? 'border-b-2 border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Lightbulb className="w-4 h-4 inline mr-1" />
            Study Tips
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6 max-h-[500px] overflow-y-auto">
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            {studyPlan.dailySchedule.map((day, index) => (
              <div key={index}>
                <h5 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500" />
                  {day.day}
                </h5>
                {/* Vertical Timeline */}
                <div className="relative pl-6 space-y-3">
                  {/* Timeline Line */}
                  <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-emerald-500 to-cyan-500" />
                  
                  {(day.sessions || day.subjects || []).map((session: any, idx: number) => (
                    <div key={idx} className="relative">
                      {/* Timeline Dot */}
                      <div className="absolute -left-[1.1rem] top-3 w-3 h-3 rounded-full bg-white dark:bg-slate-900 border-2 border-emerald-500" />
                      
                      {/* Session Card */}
                      <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <p className="font-bold text-sm text-slate-900 dark:text-white">
                              {session.subject || session.subjectName || 'Unknown'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {session.activity || (session.topics && session.topics.join(', ')) || 'Study'}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              {session.time || session.timeSlot || 'N/A'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {session.duration || 120} min
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-4">
            {studyPlan.weeklyGoals.map((weekGoal) => (
              <div key={weekGoal.week} className="bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-emerald-900/20 dark:to-cyan-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
                <h5 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 flex items-center justify-center text-white text-sm font-bold">
                    {weekGoal.week}
                  </div>
                  Week {weekGoal.week}
                </h5>
                <ul className="space-y-2">
                  {(weekGoal.goals || weekGoal.subjects?.map(s => `${s.subjectName}: ${s.topics.join(', ')}`) || []).map((goal, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                      {goal}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'tips' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-900/30 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
              <h5 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-emerald-600" />
                General Study Tips
              </h5>
              <ul className="space-y-2">
                {(Array.isArray(studyPlan.studyTips) ? studyPlan.studyTips : studyPlan.studyTips?.general || []).map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
            {!Array.isArray(studyPlan.studyTips) && studyPlan.studyTips?.subjectSpecific && (
              <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 dark:from-cyan-900/20 dark:to-cyan-900/30 rounded-xl p-4 border border-cyan-200 dark:border-cyan-800">
                <h5 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-cyan-600" />
                  Subject-Specific Tips
                </h5>
                {studyPlan.studyTips.subjectSpecific.map((subjectTip, idx: number) => (
                  <div key={idx} className="mb-4 last:mb-0">
                    <p className="font-bold text-sm text-slate-900 dark:text-white mb-2">{subjectTip.subjectName}</p>
                    <ul className="space-y-1.5">
                      {subjectTip.tips.map((tip: string, tipIdx: number) => (
                        <li key={tipIdx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-1 shrink-0" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <div className="bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-emerald-900/20 dark:to-cyan-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
              <h5 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                Exam Preparation Strategy
              </h5>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {typeof studyPlan.examPreparationStrategy === 'string' 
                  ? studyPlan.examPreparationStrategy 
                  : `${studyPlan.examPreparationStrategy?.timeline || 'Last 2 weeks'}\n\nFocus Areas:\n${studyPlan.examPreparationStrategy?.focusAreas?.join(', ') || 'All subjects'}\n\nRevision Schedule:\n${studyPlan.examPreparationStrategy?.revisionSchedule?.join('\n') || 'Review all topics'}`
                }
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          <p className="font-bold">Generated by AI Study Planner</p>
          <p>Created: {new Date(studyPlan.createdAt).toLocaleString()}</p>
        </div>
        {onArchive && studyPlan.status === 'active' && (
          <button
            onClick={onArchive}
            className="px-4 py-2 text-sm font-bold border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            Archive Plan
          </button>
        )}
      </div>
    </div>
  );
};
