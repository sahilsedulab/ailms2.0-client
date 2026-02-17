import { useState, useEffect } from 'react';
import { getPendingApprovals, approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';

const Approvals = () => {
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    fetchPendingApprovals();
  }, []);

  const fetchPendingApprovals = async () => {
    setLoading(true);
    const result = await getPendingApprovals();
    if (result.success && result.data) {
      const approvals = (result.data as any).pendingApprovals || result.data;
      setPendingApprovals(Array.isArray(approvals) ? approvals : []);
    }
    setLoading(false);
  };

  const handleApprove = async (userId: string) => {
    const result = await approveUser(userId);
    if (result.success) {
      setToast({ message: 'User approved successfully!', type: 'success' });
      fetchPendingApprovals();
    } else {
      setToast({ message: result.error || 'Failed to approve user', type: 'error' });
    }
  };

  const handleReject = async (userId: string) => {
    const reason = prompt('Enter rejection reason (optional):');
    const result = await rejectUser(userId, reason || undefined);
    if (result.success) {
      setToast({ message: 'User rejected successfully!', type: 'success' });
      fetchPendingApprovals();
    } else {
      setToast({ message: result.error || 'Failed to reject user', type: 'error' });
    }
  };

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="relative space-y-8">
        <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10 animate-slide-up-fade">
        <h2 className="text-4xl font-bold gradient-text mb-2">Pending Approvals</h2>
        <p className="text-gray-400">Review and approve university admin registrations</p>
      </div>

      {/* Pending Approvals */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <CheckCircleIcon className="w-6 h-6 text-white" />
            </div>
            <span className="gradient-text">Pending University Admin Approvals ({pendingApprovals.length})</span>
          </h3>
          <button
            onClick={fetchPendingApprovals}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading approvals...</p>
          </div>
        ) : pendingApprovals.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-gray-400">No pending approvals</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingApprovals.map((user, i) => (
              <div
                key={user.id}
                className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all animate-slideInUp"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center font-bold text-lg">
                      {user.fullname.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-semibold text-white">{user.fullname}</h4>
                      <p className="text-sm text-gray-400">{user.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-1 bg-indigo-500/20 text-indigo-400 text-xs rounded-lg">
                          {user.role.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="text-xs text-gray-500">{user.mobileNumber}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(user.id)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-xl transition-all flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(user.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-xl transition-all flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      </div>
      </div>
    </>
  );
};

export default Approvals;
