import { useEffect, useState } from 'react';
import { getUsersByRole, activateUser, deactivateUser } from '../../../api/userApi';
import type { User } from '../../../api/userApi';
import { FacultyIcon, CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import StatusFilter from '../../../components/StatusFilter';

const HODFaculty = () => {
  const [faculty, setFaculty] = useState<User[]>([]);
  const [allFaculty, setAllFaculty] = useState<User[]>([]); // Store all faculty for counting
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalFaculty, setTotalFaculty] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const departmentId = localStorage.getItem('department_id') || '';

  useEffect(() => {
    fetchFaculty();
  }, [currentPage, searchTerm, statusFilter]);

  const fetchFaculty = async () => {
    setLoading(true);
    try {
      // Always fetch all faculty for counting purposes
      const allResult = await getUsersByRole('faculty');
      if (allResult.success && allResult.data) {
        const allDeptFaculty = allResult.data.filter(f => f.departmentId === departmentId);
        setAllFaculty(allDeptFaculty); // Store all faculty for counting
      }

      // If there's a search term or filter, fetch all and filter client-side
      if (searchTerm || statusFilter !== 'all') {
        const result = await getUsersByRole('faculty');
        if (result.success && result.data) {
          let filtered = result.data.filter(f => f.departmentId === departmentId);

          // Apply status filter
          if (statusFilter === 'active') {
            filtered = filtered.filter(f => f.isActive);
          } else if (statusFilter === 'inactive') {
            filtered = filtered.filter(f => !f.isActive);
          }

          // Apply search filter
          if (searchTerm) {
            filtered = filtered.filter(member =>
              member.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
              member.email.toLowerCase().includes(searchTerm.toLowerCase())
            );
          }

          setFaculty(filtered);
          setTotalFaculty(filtered.length);
          setTotalPages(Math.ceil(filtered.length / itemsPerPage));
        } else {
          setToast({ message: result.error || 'Failed to fetch faculty', type: 'error' });
        }
      } else {
        // Server-side pagination
        const result = await getUsersByRole('faculty', currentPage, itemsPerPage);
        if (result.success && result.data) {
          const filtered = result.data.filter(f => f.departmentId === departmentId);
          setFaculty(filtered);
          if (result.pagination) {
            setTotalFaculty(result.pagination.total);
            setTotalPages(result.pagination.totalPages);
          }
        } else {
          setToast({ message: result.error || 'Failed to fetch faculty', type: 'error' });
        }
      }
    } catch (error) {
      console.error('Error fetching faculty:', error);
      setToast({ message: 'Failed to fetch faculty', type: 'error' });
    }
    setLoading(false);
  };

  const handleToggleFacultyStatus = async (userId: string, isActive: boolean) => {
    setActionLoading(userId);
    try {
      const result = isActive
        ? await deactivateUser(userId)
        : await activateUser(userId);

      if (result.success) {
        setToast({
          message: result.message || `Faculty ${isActive ? 'deactivated' : 'activated'} successfully!`,
          type: 'success'
        });
        fetchFaculty(); // Refresh the faculty list
      } else {
        setToast({ message: result.error || 'Failed to update faculty status', type: 'error' });
      }
    } catch (error) {
      console.error('Error toggling faculty status:', error);
      setToast({ message: 'Failed to update faculty status', type: 'error' });
    }
    setActionLoading(null);
  };

  const getStatusCounts = () => {
    return {
      active: allFaculty.filter(f => f.isActive).length,
      inactive: allFaculty.filter(f => !f.isActive).length,
      total: allFaculty.length
    };
  };

  const statusCounts = getStatusCounts();

  // Faculty are already filtered in fetchFaculty
  const filteredFaculty = faculty;

  const activeCount = faculty.filter(f => f.isActive).length;
  const inactiveCount = faculty.filter(f => !f.isActive).length;

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">Department Faculty</h2>
            <p className="text-gray-400">Manage faculty members in your department</p>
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

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <FacultyIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Faculty</h3>
                <p className="text-3xl font-bold text-white">{faculty.length}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Active</h3>
                <p className="text-3xl font-bold text-white">{activeCount}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Inactive</h3>
                <p className="text-3xl font-bold text-white">{inactiveCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.3s' }}>
          <div className="flex flex-col gap-4">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search faculty by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Filter by Status</h3>
              <StatusFilter
                value={statusFilter}
                onChange={setStatusFilter}
                activeCount={statusCounts.active}
                inactiveCount={statusCounts.inactive}
                totalCount={statusCounts.total}
              />
            </div>
          </div>
        </div>

        {/* Faculty List */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <FacultyIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Faculty Members ({filteredFaculty.length})</span>
            </h3>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading faculty...</p>
            </div>
          ) : filteredFaculty.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <FacultyIcon className="w-8 h-8 text-yellow-400" />
              </div>
              <p className="text-gray-400 text-lg mb-2">No faculty members found</p>
              <p className="text-gray-500 text-sm">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaculty.map((member, i) => (
                <div
                  key={member.id}
                  className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                  style={{ animationDelay: `${i * 0.02}s` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0">
                        {member.fullname.charAt(0).toUpperCase()}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{member.fullname}</h4>
                          <span className="px-2 py-1 bg-yellow-500/20 text-yellow-300 rounded-md text-xs font-medium">
                            Faculty
                          </span>
                        </div>

                        <div className="flex items-center gap-6 text-sm text-gray-400">
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <span className="truncate">{member.email}</span>
                          </div>

                          {member.mobileNumber && (
                            <div className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              <span>{member.mobileNumber}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${member.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                          }`}>
                          Status: {member.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleFacultyStatus(member.id, member.isActive)}
                          disabled={actionLoading === member.id}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 disabled:opacity-50 ${member.isActive
                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            }`}
                        >
                          {actionLoading === member.id ? (
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <CheckCircleIcon className="w-4 h-4" />
                          )}
                          {member.isActive ? 'Deactivate' : 'Activate'}
                        </button>

                        {/* <button className="px-3 py-2 bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 hover:text-purple-300 rounded-lg transition-all flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </button> */}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalFaculty > itemsPerPage && (
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg transition-all ${currentPage === page
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                      : 'bg-white/5 hover:bg-white/10 text-gray-400'
                      }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                Next
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default HODFaculty;
