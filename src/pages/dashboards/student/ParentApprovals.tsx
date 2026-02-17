import { useState, useEffect } from 'react';
import { getParentApprovalHistory, approveParent, rejectParent, type ParentLinkHistory } from '../../../api/parentApi';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { formatNumber } from '@/utils/numberUtils';

const ParentApprovals = () => {
  const [pendingParents, setPendingParents] = useState<ParentLinkHistory[]>([]);
  const [approvedParents, setApprovedParents] = useState<ParentLinkHistory[]>([]);
  const [rejectedParents, setRejectedParents] = useState<ParentLinkHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    fetchAllParents();
  }, []);

  const fetchAllParents = async () => {
    setLoading(true);
    try {
      // Single API call gets all parent link history
      const result = await getParentApprovalHistory();
      
      console.log('Parent approval history:', result);
      
      if (result.success) {
        // Set pending parents (awaiting student approval)
        setPendingParents(result.pending || []);
        
        // Set approved parents (fully approved by both student and HOD)
        setApprovedParents(result.fullyApproved || []);
        
        // Set rejected parents (rejected by HOD with reasons)
        setRejectedParents(result.rejected || []);
      } else {
        setToast({ message: result.error || 'Failed to load parent data', type: 'error' });
      }
    } catch (error) {
      console.error('Error fetching parents:', error);
      setToast({ message: 'Failed to load parent data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (linkId: string) => {
    setProcessingId(linkId);
    const result = await approveParent(linkId);
    if (result.success) {
      setToast({ message: 'Parent approved successfully! They can now access your data.', type: 'success' });
      fetchAllParents();
    } else {
      setToast({ message: result.error || 'Failed to approve parent', type: 'error' });
    }
    setProcessingId(null);
  };

  const handleReject = async (linkId: string) => {
    setProcessingId(linkId);
    const reason = prompt('Enter rejection reason (optional):');
    if (reason === null) {
      setProcessingId(null);
      return;
    }
    const result = await rejectParent(linkId, reason || 'Rejected by student');
    if (result.success) {
      setToast({ message: 'Parent link rejected successfully!', type: 'success' });
      fetchAllParents();
    } else {
      setToast({ message: result.error || 'Failed to reject parent', type: 'error' });
    }
    setProcessingId(null);
  };

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="relative space-y-8">
        <FloatingParticles />
        
        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">Parent Approvals</h2>
            <p className="text-gray-400">Review and approve parent access requests</p>
          </div>
          <button
            onClick={fetchAllParents}
            className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-pink-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Pending Approvals</h3>
                <p className="text-3xl font-bold text-white">{formatNumber(pendingParents.length)}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-green-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">HOD Approved</h3>
                <p className="text-3xl font-bold text-white">{formatNumber(pendingParents.length)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Approvals List */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-pink-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-rose-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white gradient-text">Parent Access Requests</h3>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading requests...</p>
            </div>
          ) : pendingParents.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-gray-400 text-lg mb-2">All caught up!</p>
              <p className="text-gray-500 text-sm">No pending parent approvals at the moment</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingParents.map((parent, i) => (
                <div
                  key={parent.linkId}
                  className="bg-white/5 rounded-xl p-5 border border-white/10 hover:border-white/20 transition-all animate-slideInUp group"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-14 h-14 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center font-bold text-xl flex-shrink-0">
                        {parent.parentName.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white text-lg group-hover:gradient-text transition-all">{parent.parentName}</h4>
                        <p className="text-sm text-gray-400 truncate">{parent.parentEmail}</p>
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            {parent.parentMobile}
                          </span>
                          {/* <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg font-medium flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            HOD Approved
                          </span> */}
                        </div>
                        {/* <p className="text-xs text-gray-500 mt-2">
                          Requested: {new Date(parent.createdAt).toLocaleDateString()} • 
                          HOD Approved: {new Date(parent.hodApprovedAt).toLocaleDateString()}
                        </p> */}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleApprove(parent.linkId)}
                        disabled={processingId === parent.linkId}
                        className="px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-600/50 rounded-xl transition-all flex items-center gap-2 font-medium"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {processingId === parent.linkId ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        onClick={() => handleReject(parent.linkId)}
                        disabled={processingId === parent.linkId}
                        className="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 rounded-xl transition-all flex items-center gap-2 font-medium"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        {processingId === parent.linkId ? 'Processing...' : 'Reject'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Approved Parents */}
        {approvedParents.length > 0 && (
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-green-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white gradient-text">Approved Parents ({approvedParents.length})</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {approvedParents.map((parent, i) => (
                <div
                  key={parent.linkId}
                  className="bg-white/5 rounded-xl p-5 border border-white/10 hover:border-green-500/30 transition-all animate-slideInUp group"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0">
                      {parent.parentName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-white text-lg group-hover:text-green-400 transition-all">{parent.parentName}</h4>
                      <p className="text-sm text-gray-400 truncate">{parent.parentEmail}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {parent.parentMobile}
                        </span>
                        <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg font-medium capitalize">
                          {parent.relationshipType}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Approved: {parent.hodApprovedAt ? new Date(parent.hodApprovedAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Rejected Parents */}
        {rejectedParents.length > 0 && (
          <div className="glass-effect rounded-2xl p-6 border border-red-500/30 bg-red-500/5 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.5s' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center animate-scale-pulse">
                <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white gradient-text">Rejected by HOD ({rejectedParents.length})</h3>
            </div>

            <div className="space-y-4">
              {rejectedParents.map((parent, i) => (
                <div
                  key={parent.linkId}
                  className="bg-red-500/5 rounded-xl p-5 border border-red-500/20 hover:border-red-500/30 transition-all animate-slideInUp"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0">
                      {parent.parentName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h4 className="font-semibold text-white text-lg">{parent.parentName}</h4>
                          <p className="text-sm text-gray-400 truncate">{parent.parentEmail}</p>
                        </div>
                        <span className="px-3 py-1 bg-red-500/20 text-red-400 text-xs rounded-lg font-medium whitespace-nowrap">
                          Rejected by HOD
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {parent.parentMobile}
                        </span>
                        <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg font-medium capitalize">
                          {parent.relationshipType}
                        </span>
                      </div>
                      <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-xs text-red-400 font-semibold mb-1">Rejection Reason:</p>
                        <p className="text-sm text-gray-300">{parent.rejectionReason}</p>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Rejected: {parent.rejectedAt ? new Date(parent.rejectedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info Box */}
        <div className="glass-effect rounded-2xl p-6 border border-blue-500/30 bg-blue-500/5 relative z-10 animate-fade-in" style={{ animationDelay: '0.6s' }}>
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="text-white font-semibold mb-2">About Parent Access</h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                Parent link requests go through a two-step approval process: First you approve, then your HOD reviews and approves. By approving, you allow the parent to view your academic information including grades, attendance, and progress reports. You can revoke access at any time from your settings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ParentApprovals;
