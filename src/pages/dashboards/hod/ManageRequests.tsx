import { useEffect, useState } from 'react';
import { getPendingSubjectRequests, approveSubjectRequest, rejectSubjectRequest } from '../../../api/organizationApi';
import { FacultyIcon, PendingIcon, CheckCircleIcon, BookIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';

interface SubjectRequest {
  requestId: string;
  faculty: {
    id: string;
    fullname: string;
    email: string;
    departmentId: string;
    isCrossDepartment: boolean;
  };
  subject: {
    id: string;
    code: string;
    name: string;
    credits?: number;
  };
  message?: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

const ManageRequests = () => {
  const [requests, setRequests] = useState<SubjectRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log('Fetching pending subject requests...');
      const result = await getPendingSubjectRequests();
      
      if (result.success && result.requests) {
        console.log('Subject requests fetched:', result.requests);
        // Ensure requests is always an array and has safe data
        const safeRequests = Array.isArray(result.requests) ? result.requests.map(req => ({
          ...req,
          faculty: {
            ...req.faculty,
            fullname: req.faculty?.fullname || 'Unknown Faculty',
            email: req.faculty?.email || 'No email'
          },
          subject: {
            ...req.subject,
            name: req.subject?.name || 'Unknown Subject',
            code: req.subject?.code || 'N/A'
          },
          status: req.status || 'pending',
          requestedAt: req.requestedAt || new Date().toISOString()
        })) : [];
        
        setRequests(safeRequests);
      } else {
        console.warn('Failed to fetch subject requests:', result.error);
        if (result.error && !result.error.includes('404')) {
          setToast({ message: result.error || 'Failed to fetch requests', type: 'error' });
        }
        setRequests([]);
      }
    } catch (error) {
      console.error('Error fetching requests:', error);
      setToast({ message: 'Failed to fetch requests. Please try again.', type: 'error' });
      setRequests([]);
    }
    setLoading(false);
  };

  const handleApproveRequest = async (requestId: string) => {
    setActionLoading(requestId);
    try {
      console.log('Approving request:', requestId);
      const result = await approveSubjectRequest(requestId);
      
      if (result.success) {
        setToast({ message: result.message || 'Request approved successfully!', type: 'success' });
        // Refresh the requests list
        fetchData();
      } else {
        setToast({ message: result.error || 'Failed to approve request', type: 'error' });
      }
    } catch (error) {
      console.error('Error approving request:', error);
      setToast({ message: 'Failed to approve request', type: 'error' });
    }
    setActionLoading(null);
  };

  const handleRejectRequest = async (requestId: string) => {
    setActionLoading(requestId);
    try {
      console.log('Rejecting request:', requestId);
      const result = await rejectSubjectRequest(requestId, 'Request rejected by HOD');
      
      if (result.success) {
        setToast({ message: result.message || 'Request rejected successfully!', type: 'success' });
        // Refresh the requests list
        fetchData();
      } else {
        setToast({ message: result.error || 'Failed to reject request', type: 'error' });
      }
    } catch (error) {
      console.error('Error rejecting request:', error);
      setToast({ message: 'Failed to reject request', type: 'error' });
    }
    setActionLoading(null);
  };

  const filteredRequests = requests.filter(request => {
    try {
      const matchesSearch = request.faculty?.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           request.faculty?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           request.subject?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           request.subject?.code?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus === 'all' || request.status === filterStatus;
      
      return matchesSearch && matchesStatus;
    } catch (error) {
      console.error('Error filtering request:', error, request);
      return false;
    }
  });

  const pendingCount = Array.isArray(requests) ? requests.filter(r => r?.status === 'pending').length : 0;
  const approvedCount = Array.isArray(requests) ? requests.filter(r => r?.status === 'approved').length : 0;
  const rejectedCount = Array.isArray(requests) ? requests.filter(r => r?.status === 'rejected').length : 0;

  // Error boundary
  if (hasError) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-red-400 text-lg mb-2">Something went wrong</p>
          <p className="text-gray-500 text-sm mb-4">There was an error loading the manage requests page</p>
          <button
            onClick={() => {
              setHasError(false);
              fetchData();
            }}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  try {
    return (
      <>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        
        <div className="relative space-y-8">
        <FloatingParticles />
        
        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">Manage Subject Requests</h2>
            <p className="text-gray-400">Review and approve faculty requests to teach subjects</p>
          </div>
          <button
            onClick={fetchData}
            className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-orange-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <PendingIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Pending</h3>
                <p className="text-3xl font-bold text-white">{pendingCount}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-green-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <CheckCircleIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Approved</h3>
                <p className="text-3xl font-bold text-white">{approvedCount}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-red-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Rejected</h3>
                <p className="text-3xl font-bold text-white">{rejectedCount}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-blue-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <FacultyIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Requests</h3>
                <p className="text-3xl font-bold text-white">{requests.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search by faculty name, email, or subject..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-all"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Requests List */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <PendingIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Subject Requests ({filteredRequests.length})</span>
            </h3>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading requests...</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <PendingIcon className="w-8 h-8 text-purple-400" />
              </div>
              <p className="text-gray-400 text-lg mb-2">
                {requests.length === 0 ? 'No subject requests yet' : 'No requests found'}
              </p>
              <p className="text-gray-500 text-sm">
                {requests.length === 0 
                  ? 'Faculty subject requests will appear here when submitted' 
                  : 'Try adjusting your search or filters'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request, i) => {
                try {
                  return (
                    <div
                      key={request.requestId || `request-${i}`}
                      className="glass-effect rounded-xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                      style={{ animationDelay: `${i * 0.02}s` }}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0">
                            {(request.faculty?.fullname || 'U').charAt(0).toUpperCase()}
                          </div>
                      
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{request.faculty?.fullname || 'Unknown Faculty'}</h4>
                          <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                            request.status === 'pending' ? 'bg-orange-500/20 text-orange-300' :
                            request.status === 'approved' ? 'bg-green-500/20 text-green-300' :
                            'bg-red-500/20 text-red-300'
                          }`}>
                            {(request.status || 'pending').toUpperCase()}
                          </span>
                          {request.faculty?.isCrossDepartment && (
                            <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-md text-xs font-medium">
                              CROSS-DEPT
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-6 text-sm text-gray-400 mb-2">
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 002 2v10a2 2 0 002 2z" />
                            </svg>
                            <span className="truncate">{request.faculty?.email || 'No email'}</span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6m-6 0l-2 2m8-2l2 2m-2-2v12a2 2 0 01-2 2H8a2 2 0 01-2-2V9" />
                            </svg>
                            <span>{new Date(request.requestedAt).toLocaleDateString()}</span>
                          </div>
                        </div>

                        {request.message && (
                          <p className="text-sm text-gray-300 italic mb-2">"{request.message}"</p>
                        )}
                      </div>
                    </div>
                    
                    {request.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApproveRequest(request.requestId)}
                          disabled={actionLoading === request.requestId}
                          className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
                        >
                          {actionLoading === request.requestId ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <CheckCircleIcon className="w-4 h-4" />
                          )}
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectRequest(request.requestId)}
                          disabled={actionLoading === request.requestId}
                          className="px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
                        >
                          {actionLoading === request.requestId ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          )}
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Requested Subject */}
                  <div className="border-t border-white/10 pt-4">
                    <h5 className="text-sm font-medium text-gray-400 mb-3">Requested Subject:</h5>
                    <div className="flex flex-wrap gap-2">
                      {request.subject ? (
                        <div className="flex items-center gap-2 px-3 py-2 bg-blue-500/20 text-blue-300 rounded-lg text-sm">
                          <BookIcon className="w-4 h-4" />
                          <span>{request.subject.name} ({request.subject.code})</span>
                          {request.subject.credits && (
                            <span className="text-xs bg-blue-600/30 px-1 py-0.5 rounded">
                              {request.subject.credits} credits
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-gray-500 text-sm">No subject specified</p>
                      )}
                    </div>
                  </div>
                </div>
                  );
                } catch (error) {
                  console.error('Error rendering request:', error, request);
                  return (
                    <div key={`error-${i}`} className="glass-effect rounded-xl p-6 border border-red-500/20 bg-red-500/5">
                      <p className="text-red-400">Error displaying request #{request.requestId || i}</p>
                    </div>
                  );
                }
              })}
            </div>
          )}
        </div>
      </div>
    </>
    );
  } catch (error) {
    console.error('Critical error in ManageRequests component:', error);
    setHasError(true);
    return null;
  }
};

export default ManageRequests;