import { useState, useEffect } from 'react';
import { approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { CheckCircleIcon, PendingIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';

const HODApprovals = () => {
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalApprovals, setTotalApprovals] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    setCurrentPage(1); // Reset to page 1 when search changes
  }, [searchQuery]);

  useEffect(() => {
    fetchPendingApprovals();
  }, [currentPage, searchQuery]);

  const fetchPendingApprovals = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        setLoading(false);
        return;
      }

      // Build URL with pagination and search parameters
      const params = new URLSearchParams();
      if (searchQuery) {
        // Client-side filtering when searching - fetch all
        // No pagination params
        params.append('search', searchQuery);
      } else {
        // Server-side pagination when not searching
        params.append('page', currentPage.toString());
        params.append('limit', itemsPerPage.toString());
      }

      const url = `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/auth/approvals/pending?${params.toString()}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch approvals');
      }

      const data = await response.json();
      console.log('Approvals data:', data); // Debug log
      
      const approvals = data.pendingApprovals || [];
      
      if (searchQuery) {
        // Client-side pagination for search results
        setPendingApprovals(approvals);
        setTotalApprovals(approvals.length);
        setTotalPages(Math.ceil(approvals.length / itemsPerPage));
      } else {
        // Server-side pagination
        setPendingApprovals(approvals);
        if (data.pagination) {
          setTotalApprovals(data.pagination.total);
          setTotalPages(data.pagination.totalPages);
        } else {
          setTotalApprovals(approvals.length);
          setTotalPages(Math.ceil(approvals.length / itemsPerPage));
        }
      }
    } catch (error) {
      console.error('Error fetching approvals:', error);
      setToast({ message: 'Failed to load approvals', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Paginate approvals for client-side filtering
  const paginatedApprovals = () => {
    if (searchQuery) {
      // Client-side pagination when searching
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      return pendingApprovals.slice(startIndex, endIndex);
    }
    // Server-side pagination - already paginated
    return pendingApprovals;
  };

  const handleApprove = async (userId: string) => {
    setProcessingId(userId);
    const result = await approveUser(userId);
    if (result.success) {
      setToast({ message: 'User approved successfully!', type: 'success' });
      fetchPendingApprovals();
    } else {
      setToast({ message: result.error || 'Failed to approve user', type: 'error' });
    }
    setProcessingId(null);
  };

  const handleReject = async (userId: string) => {
    setProcessingId(userId);
    const reason = prompt('Enter rejection reason (optional):');
    const result = await rejectUser(userId, reason || undefined);
    if (result.success) {
      setToast({ message: 'User rejected successfully!', type: 'success' });
      fetchPendingApprovals();
    } else {
      setToast({ message: result.error || 'Failed to reject user', type: 'error' });
    }
    setProcessingId(null);
  };

  const facultyCount = paginatedApprovals().filter(u => u.role === 'faculty').length;
  const studentCount = paginatedApprovals().filter(u => u.role === 'student').length;

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">Pending Approvals</h2>
          <p className="text-gray-400">Review and approve faculty & student registrations</p>
        </div>
        <button
          onClick={fetchPendingApprovals}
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
            <div className="w-14 h-14 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <PendingIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Total Pending</h3>
              <p className="text-3xl font-bold text-white">{totalApprovals}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Faculty</h3>
              <p className="text-3xl font-bold text-white">{facultyCount}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Students</h3>
              <p className="text-3xl font-bold text-white">{studentCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="glass-effect rounded-2xl p-4 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.3s' }}>
        <div className="relative">
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Approvals List */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <CheckCircleIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">Approval Requests ({paginatedApprovals().length})</h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading approvals...</p>
          </div>
        ) : paginatedApprovals().length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-gray-400 text-lg mb-2">
              {searchQuery ? 'No approvals found' : 'All caught up!'}
            </p>
            <p className="text-gray-500 text-sm">
              {searchQuery ? 'Try adjusting your search' : 'No pending approvals at the moment'}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="mt-4 text-purple-400 hover:text-purple-300 text-sm"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedApprovals().map((user, i) => (
              <div
                key={user.id}
                className="bg-white/5 rounded-xl p-5 border border-white/10 hover:border-white/20 transition-all animate-slideInUp group"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-14 h-14 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center font-bold text-xl flex-shrink-0">
                      {user.fullname.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-white text-lg group-hover:gradient-text transition-all">{user.fullname}</h4>
                      <p className="text-sm text-gray-400 truncate">{user.email}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`px-3 py-1 text-xs rounded-lg font-medium ${
                          user.role === 'faculty' 
                            ? 'bg-blue-500/20 text-blue-400' 
                            : 'bg-purple-500/20 text-purple-400'
                        }`}>
                          {user.role.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {user.mobileNumber}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleApprove(user.id)}
                      disabled={processingId === user.id}
                      className="px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-600/50 rounded-xl transition-all flex items-center gap-2 font-medium"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {processingId === user.id ? 'Processing...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => handleReject(user.id)}
                      disabled={processingId === user.id}
                      className="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 rounded-xl transition-all flex items-center gap-2 font-medium"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      {processingId === user.id ? 'Processing...' : 'Reject'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* Pagination */}
        {!loading && totalApprovals > itemsPerPage && (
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
                  className={`px-3 py-2 rounded-lg transition-all ${
                    currentPage === page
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

export default HODApprovals;
