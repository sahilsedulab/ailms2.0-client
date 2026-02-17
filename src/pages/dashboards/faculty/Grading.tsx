import { useState } from 'react';
import { AssignmentIcon, TargetIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';

const FacultyGrading = () => {
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [selectedType, setSelectedType] = useState<'all' | 'pending' | 'graded'>('pending');

  const courses = [
    { id: 'all', name: 'All Courses' },
    { id: 'ds', name: 'Data Structures' },
    { id: 'algo', name: 'Algorithms' },
    { id: 'db', name: 'Database Systems' },
  ];

  const assignments = [
    { id: 1, title: 'Assignment 3: Binary Trees', course: 'Data Structures', submitted: 42, total: 45, pending: 3, dueDate: '2024-01-15', status: 'pending' },
    { id: 2, title: 'Mid-term Exam', course: 'Algorithms', submitted: 38, total: 38, pending: 0, dueDate: '2024-01-10', status: 'graded' },
    { id: 3, title: 'Lab Assignment 5', course: 'Database Systems', submitted: 40, total: 42, pending: 2, dueDate: '2024-01-18', status: 'pending' },
    { id: 4, title: 'Quiz 2', course: 'Data Structures', submitted: 45, total: 45, pending: 0, dueDate: '2024-01-08', status: 'graded' },
    { id: 5, title: 'Project Phase 1', course: 'Algorithms', submitted: 35, total: 38, pending: 3, dueDate: '2024-01-20', status: 'pending' },
  ];

  const filteredAssignments = assignments.filter(assignment => {
    const matchesCourse = selectedCourse === 'all' || assignment.course === courses.find(c => c.id === selectedCourse)?.name;
    const matchesType = selectedType === 'all' || 
                       (selectedType === 'pending' && assignment.pending > 0) ||
                       (selectedType === 'graded' && assignment.pending === 0);
    return matchesCourse && matchesType;
  });

  const stats = {
    totalAssignments: assignments.length,
    pendingGrading: assignments.filter(a => a.pending > 0).length,
    gradedAssignments: assignments.filter(a => a.pending === 0).length,
    totalSubmissions: assignments.reduce((sum, a) => sum + a.submitted, 0),
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10 animate-slide-up-fade">
        <h2 className="text-4xl font-bold gradient-text mb-2">Grading Center</h2>
        <p className="text-gray-400">Grade assignments, exams, and track student performance</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <AssignmentIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Total Assignments</h3>
              <p className="text-3xl font-bold text-white">{stats.totalAssignments}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Pending Grading</h3>
              <p className="text-3xl font-bold text-white">{stats.pendingGrading}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Graded</h3>
              <p className="text-3xl font-bold text-white">{stats.gradedAssignments}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <TargetIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Submissions</h3>
              <p className="text-3xl font-bold text-white">{stats.totalSubmissions}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-400 mb-2">Filter by Course</label>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-all"
            >
              {courses.map(course => (
                <option key={course.id} value={course.id} className="bg-gray-900">
                  {course.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-400 mb-2">Filter by Status</label>
            <div className="flex gap-2">
              {(['all', 'pending', 'graded'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`flex-1 px-6 py-3 rounded-xl font-medium transition-all ${
                    selectedType === type
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Assignments List */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.5s' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <AssignmentIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">Assignments & Exams</h3>
        </div>

        {filteredAssignments.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-gray-400 text-lg mb-2">All caught up!</p>
            <p className="text-gray-500 text-sm">No assignments match your filters</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAssignments.map((assignment, i) => (
              <div
                key={assignment.id}
                className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-white/20 transition-all animate-slideInUp group"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-white group-hover:gradient-text transition-all mb-2">
                      {assignment.title}
                    </h4>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg font-medium">
                        {assignment.course}
                      </span>
                      <span className="text-gray-400">Due: {assignment.dueDate}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    {assignment.pending > 0 ? (
                      <span className="px-4 py-2 bg-orange-500/20 text-orange-400 rounded-lg font-medium text-sm">
                        {assignment.pending} Pending
                      </span>
                    ) : (
                      <span className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg font-medium text-sm">
                        ✓ Graded
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Submitted</p>
                    <p className="text-lg font-bold text-white">{assignment.submitted}/{assignment.total}</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Completion</p>
                    <p className="text-lg font-bold text-white">
                      {Math.round((assignment.submitted / assignment.total) * 100)}%
                    </p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Avg Score</p>
                    <p className="text-lg font-bold text-white">
                      {assignment.pending === 0 ? '85%' : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all text-sm font-medium">
                    {assignment.pending > 0 ? 'Grade Submissions' : 'View Grades'}
                  </button>
                  <button className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all text-sm font-medium">
                    Export
                  </button>
                  <button className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all text-sm font-medium">
                    Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Grade Distribution */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.6s' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <TargetIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">Grade Distribution</h3>
        </div>
        
        <div className="h-48 flex items-end justify-between gap-3">
          {[
            { grade: 'A', count: 45, color: 'from-green-600 to-emerald-600' },
            { grade: 'B', count: 65, color: 'from-blue-600 to-cyan-600' },
            { grade: 'C', count: 35, color: 'from-yellow-600 to-orange-600' },
            { grade: 'D', count: 15, color: 'from-orange-600 to-red-600' },
            { grade: 'F', count: 5, color: 'from-red-600 to-pink-600' },
          ].map((item, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <div className="text-sm font-semibold text-white">{item.count}</div>
              <div 
                className={`w-full bg-gradient-to-t ${item.color} rounded-t-lg animate-growUp`}
                style={{ height: `${item.count}%`, animationDelay: `${i * 0.1}s` }}
              ></div>
              <span className="text-xs text-gray-400 font-bold">{item.grade}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FacultyGrading;
