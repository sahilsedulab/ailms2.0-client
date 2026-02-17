import { useEffect, useState } from 'react';
import { getUsersByRole } from '../../../api/userApi';
import type { User } from '../../../api/userApi';
import { FacultyIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';

const CollegeFaculty = () => {
  const [faculty, setFaculty] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const collegeId = localStorage.getItem('college_id') || '';

  useEffect(() => {
    fetchFaculty();
  }, []);

  const fetchFaculty = async () => {
    setLoading(true);
    const result = await getUsersByRole('faculty');
    if (result.success && result.data) {
      const filteredFaculty = result.data.filter(f => f.collegeId === collegeId);
      setFaculty(filteredFaculty);
    }
    setLoading(false);
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">Faculty Management</h2>
          <p className="text-gray-400">Manage faculty members in your college</p>
        </div>
        <button
          onClick={fetchFaculty}
          className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Faculty Grid */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <FacultyIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">All Faculty ({faculty.length})</h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading faculty...</p>
          </div>
        ) : faculty.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <FacultyIcon className="w-8 h-8 text-orange-400" />
            </div>
            <p className="text-gray-400">No faculty members found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {faculty.map((member, i) => (
              <div
                key={member.id}
                className="glass-effect rounded-xl p-5 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0">
                    {member.fullname.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-white group-hover:gradient-text transition-all truncate">{member.fullname}</h4>
                    <p className="text-xs text-gray-400 truncate">{member.email}</p>
                    <p className="text-xs text-gray-500 mt-1">{member.mobileNumber}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-1 rounded-lg ${
                      member.isApproved 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {member.isApproved ? 'Approved' : 'Pending'}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-lg ${
                      member.isActive
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      Status: {member.isActive ? 'Active' : 'Inactive'}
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

export default CollegeFaculty;
