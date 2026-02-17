import { useEffect, useState } from 'react';
import { getUsersByRole } from '../../../api/userApi';
import type { User } from '../../../api/userApi';
import { StudentIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';

const CollegeStudents = () => {
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const collegeId = localStorage.getItem('college_id') || '';

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    const result = await getUsersByRole('student');
    if (result.success && result.data) {
      const filteredStudents = result.data.filter(s => s.collegeId === collegeId);
      setStudents(filteredStudents);
    }
    setLoading(false);
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">Students Management</h2>
          <p className="text-gray-400">Manage students in your college</p>
        </div>
        <button
          onClick={fetchStudents}
          className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Students Grid */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <StudentIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">All Students ({students.length})</h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading students...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <StudentIcon className="w-8 h-8 text-purple-400" />
            </div>
            <p className="text-gray-400">No students found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {students.map((student, i) => (
              <div
                key={student.id}
                className="glass-effect rounded-xl p-5 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0">
                    {student.fullname.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-white group-hover:gradient-text transition-all truncate">{student.fullname}</h4>
                    <p className="text-xs text-gray-400 truncate">{student.email}</p>
                    <p className="text-xs text-gray-500 mt-1">{student.mobileNumber}</p>
                    {student.year && (
                      <p className="text-xs text-gray-500 mt-1">Year {student.year}</p>
                    )}
                  </div>
                </div>
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-1 rounded-lg ${
                      student.isApproved 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {student.isApproved ? 'Approved' : 'Pending'}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-lg ${
                      student.isActive
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      Status: {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="text-xs text-gray-500 italic">
                      Managed by HOD
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CollegeStudents;
