import { useState, useEffect } from 'react';
import { getPendingApprovals, approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { CheckCircleIcon, PendingIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { Button } from "@/components/ui/button";
import { Check, X, RefreshCw } from "lucide-react";
import { formatNumber } from '@/utils/numberUtils';

const UniversityApprovals = () => {
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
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

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">Pending Approvals</h2>
          <p className="text-gray-400">Review and approve college admin registrations</p>
        </div>
        <Button
          onClick={fetchPendingApprovals}
          variant="outline"
          className="animate-bounce-in"
        >
          <RefreshCw className="w-5 h-5 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <PendingIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Pending Approvals</h3>
              <p className="text-3xl font-bold text-white">{formatNumber(pendingApprovals.length)}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <CheckCircleIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">College Admins</h3>
              <p className="text-3xl font-bold text-white">{formatNumber(pendingApprovals.filter(u => u.role === 'college_admin').length)}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Awaiting Action</h3>
              <p className="text-3xl font-bold text-white">{formatNumber(pendingApprovals.length)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Approvals List */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.3s' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <CheckCircleIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">Approval Requests</h3>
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
            <p className="text-gray-400 text-lg mb-2">All caught up!</p>
            <p className="text-gray-500 text-sm">No pending approvals at the moment</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingApprovals.map((user, i) => (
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
                        <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 text-xs rounded-lg font-medium">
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
                    <Button
                      onClick={() => handleApprove(user.id)}
                      disabled={processingId === user.id}
                      className="bg-green-600 hover:bg-green-700 text-white hover:text-white"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      {processingId === user.id ? 'Processing...' : 'Approve'}
                    </Button>
                    <Button
                      onClick={() => handleReject(user.id)}
                      disabled={processingId === user.id}
                      variant="destructive"
                      className="text-white hover:text-white"
                    >
                      <X className="w-4 h-4 mr-2" />
                      {processingId === user.id ? 'Processing...' : 'Reject'}
                    </Button>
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

export default UniversityApprovals;
