import { useState, useEffect } from 'react';
import { getPendingApprovals } from '../../../api/approvalApi';
import { approveParentLinkByHod, rejectParentLinkByHod } from '../../../api/parentApi';

interface ParentLink {
  linkId: string;
  parentId: string;
  parentEmail: string;
  parentName: string;
  relationshipType: string;
  studentId: string;
  studentEmail: string;
  studentName: string;
  createdAt: string;
  type: string;
}

const ParentApprovals = () => {
  const [parentLinks, setParentLinks] = useState<ParentLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedLink, setSelectedLink] = useState<ParentLink | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchApprovals();
  }, []);

  const fetchApprovals = async () => {
    setLoading(true);
    const result = await getPendingApprovals();
    console.log('HOD Pending Approvals Result:', result);
    
    if (result.success && result.data) {
      // Extract pendingParentLinks from the response
      const links = (result.data as any).pendingParentLinks || [];
      console.log('Parent Links:', links);
      console.log('Parent Links Count:', links.length);
      setParentLinks(links);
    } else {
      console.error('Failed to fetch approvals:', result.error);
    }
    setLoading(false);
  };

  const handleApprove = async (linkId: string) => {
    setProcessingId(linkId);
    const result = await approveParentLinkByHod(linkId);
    
    if (result.success) {
      setToast({ message: result.message || 'Parent link approved successfully!', type: 'success' });
      setParentLinks(prev => prev.filter(link => link.linkId !== linkId));
    } else {
      setToast({ message: result.error || 'Failed to approve parent link', type: 'error' });
    }
    setProcessingId(null);
  };

  const openRejectModal = (link: ParentLink) => {
    setSelectedLink(link);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const closeRejectModal = () => {
    setShowRejectModal(false);
    setSelectedLink(null);
    setRejectionReason('');
  };

  const handleRejectSubmit = async () => {
    if (!selectedLink) return;
    
    if (!rejectionReason.trim()) {
      setToast({ message: 'Please provide a rejection reason', type: 'error' });
      return;
    }
    
    setProcessingId(selectedLink.linkId);
    const result = await rejectParentLinkByHod(selectedLink.linkId, rejectionReason);
    
    if (result.success) {
      setToast({ message: result.message || 'Parent link rejected successfully!', type: 'success' });
      setParentLinks(prev => prev.filter(link => link.linkId !== selectedLink.linkId));
      closeRejectModal();
    } else {
      setToast({ message: result.error || 'Failed to reject parent link', type: 'error' });
    }
    setProcessingId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading parent approvals...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-xl shadow-lg animate-slide-up-fade ${
          toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        }`}>
          <p className="text-white font-medium">{toast.message}</p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Parent Link Approvals</h1>
          <p className="text-gray-400">Review and approve parent-student link requests (Student already approved)</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-pink-500/10 border border-pink-500/30 rounded-xl">
          <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-pink-400 font-semibold">{parentLinks.length} Pending</span>
        </div>
      </div>

      {/* Approvals List */}
      {parentLinks.length === 0 ? (
        <div className="glass-effect rounded-2xl p-12 text-center border border-white/10">
          <div className="w-20 h-20 bg-gradient-to-r from-pink-500/20 to-rose-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">All Caught Up!</h3>
          <p className="text-gray-400">No pending parent link approvals at the moment.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {parentLinks.map((link, index) => (
            <div
              key={link.linkId}
              className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-pink-500/30 transition-all duration-300 animate-slide-up-fade"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex items-start justify-between gap-6">
                {/* Student Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center font-bold text-white shadow-lg">
                      {link.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{link.studentName}</h3>
                      <p className="text-sm text-gray-400">{link.studentEmail}</p>
                      <span className="inline-block mt-1 px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg font-medium">
                        ✓ Student Approved
                      </span>
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center gap-2 mb-4 ml-6">
                    <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                    <span className="text-sm text-gray-400">linked with</span>
                  </div>

                  {/* Parent Info */}
                  <div className="flex items-center gap-3 ml-6">
                    <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl flex items-center justify-center font-bold text-white shadow-lg">
                      {link.parentName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{link.parentName}</h3>
                      <p className="text-sm text-gray-400">{link.parentEmail}</p>
                      <span className="inline-block mt-1 px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg font-medium capitalize">
                        {link.relationshipType}
                      </span>
                    </div>
                  </div>

                  {/* Request Date */}
                  <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Requested {new Date(link.createdAt).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric', 
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => handleApprove(link.linkId)}
                    disabled={processingId === link.linkId}
                    className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {processingId === link.linkId ? (
                      <>
                        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Approve
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => openRejectModal(link)}
                    disabled={processingId === link.linkId}
                    className="px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white font-semibold rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && selectedLink && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
          <div className="glass-effect rounded-2xl p-8 max-w-md w-full mx-4 border border-red-500/30 animate-scale-in">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Reject Parent Link</h3>
                <p className="text-sm text-gray-400">This will notify the student</p>
              </div>
            </div>

            <div className="mb-6">
              <div className="bg-white/5 rounded-xl p-4 mb-4">
                <p className="text-sm text-gray-400 mb-2">Student</p>
                <p className="text-white font-semibold">{selectedLink.studentName}</p>
                <p className="text-sm text-gray-400">{selectedLink.studentEmail}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-sm text-gray-400 mb-2">Parent</p>
                <p className="text-white font-semibold">{selectedLink.parentName}</p>
                <p className="text-sm text-gray-400">{selectedLink.parentEmail}</p>
                <span className="inline-block mt-2 px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg font-medium capitalize">
                  {selectedLink.relationshipType}
                </span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Rejection Reason <span className="text-red-400">*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a clear reason for rejection..."
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-red-500/50 focus:ring-2 focus:ring-red-500/20 transition-all resize-none"
                rows={4}
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-2">
                The student will see this reason and can take appropriate action.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={closeRejectModal}
                disabled={processingId === selectedLink.linkId}
                className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                disabled={processingId === selectedLink.linkId || !rejectionReason.trim()}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white font-semibold rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
              >
                {processingId === selectedLink.linkId ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Rejecting...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Confirm Rejection
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentApprovals;
