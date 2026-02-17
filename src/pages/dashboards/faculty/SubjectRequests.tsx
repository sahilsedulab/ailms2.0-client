import { useEffect, useState } from 'react';
import { getAllSubjects, getFacultyDashboard, requestSubjects, getMySubjectRequests } from '../../../api/organizationApi';
import type { Subject } from '../../../api/organizationApi';
import { BookIcon, PendingIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { formatNumber } from '@/utils/numberUtils';

const SubjectRequests = () => {
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [mySubjects, setMySubjects] = useState<Subject[]>([]);
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestLoading, setRequestLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'request' | 'my-requests'>('request');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const departmentId = localStorage.getItem('department_id') || '';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [allSubjectsRes, dashboardRes, myRequestsRes] = await Promise.all([
        getAllSubjects(),
        getFacultyDashboard(),
        getMySubjectRequests()
      ]);

      setAllSubjects(allSubjectsRes.filter(s => s.isActive && s.departmentId !== departmentId));

      if (dashboardRes.success && dashboardRes.data) {
        setMySubjects(dashboardRes.data.subjects || []);
      }

      if (myRequestsRes.success && myRequestsRes.requests) {
        // Handle both array and object response formats
        if (Array.isArray(myRequestsRes.requests)) {
          // If it's already an array, use it directly
          setMyRequests(myRequestsRes.requests);
        } else if (typeof myRequestsRes.requests === 'object' && myRequestsRes.requests !== null) {
          // If it's an object with pending/approved/rejected properties, flatten them
          const requestsObj = myRequestsRes.requests as any;
          const allRequests = [
            ...(Array.isArray(requestsObj.pending) ? requestsObj.pending : []),
            ...(Array.isArray(requestsObj.approved) ? requestsObj.approved : []),
            ...(Array.isArray(requestsObj.rejected) ? requestsObj.rejected : [])
          ];
          setMyRequests(allRequests);
        } else {
          setMyRequests([]);
        }
      } else {
        setMyRequests([]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setToast({ message: 'Failed to fetch data', type: 'error' });
    }
    setLoading(false);
  };

  const handleRequestSubjects = async () => {
    if (selectedSubjects.length === 0) {
      setToast({ message: 'Please select at least one subject', type: 'error' });
      return;
    }

    setRequestLoading(true);
    try {
      const result = await requestSubjects(selectedSubjects);

      if (result.success) {
        setToast({ message: result.message || 'Subject request sent successfully!', type: 'success' });
        setSelectedSubjects([]);
      } else {
        setToast({ message: result.error || 'Failed to send request', type: 'error' });
      }
    } catch (error) {
      console.error('Error requesting subjects:', error);
      setToast({ message: 'Failed to send request', type: 'error' });
    }
    setRequestLoading(false);
  };

  const availableSubjects = allSubjects.filter(subject =>
    !mySubjects.some(s => s.id === subject.id) &&
    (subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subject.code.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">Subject Requests</h2>
            <p className="text-gray-400">Request to teach additional subjects and track your requests</p>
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

        {/* Tab Navigation */}
        <div className="glass-effect rounded-2xl p-2 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.1s' }}>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('request')}
              className={`flex-1 px-6 py-3 rounded-xl transition-all text-white !text-white flex items-center justify-center gap-2 ${activeTab === 'request'
                ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Request Subjects
            </button>
            <button
              onClick={() => setActiveTab('my-requests')}
              className={`flex-1 px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'my-requests'
                ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white !text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <PendingIcon className="w-5 h-5" />
              My Requests ({formatNumber(myRequests?.length || 0)})
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <BookIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">My Subjects</h3>
                <p className="text-3xl font-bold text-white">{formatNumber(mySubjects.length)}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-green-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Available</h3>
                <p className="text-3xl font-bold text-white">{formatNumber(availableSubjects.length)}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-orange-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <PendingIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">
                  {activeTab === 'request' ? 'Selected' : 'Pending'}
                </h3>
                <p className="text-3xl font-bold text-white">
                  {/* {activeTab === 'request'
                    ? formatNumber(selectedSubjects.length)
                    : formatNumber(myRequests.filter(r => r.status === 'pending').length)
                  } */}
                </p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-blue-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Requests</h3>
                <p className="text-3xl font-bold text-white">{formatNumber(myRequests?.length || 0)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.3s' }}>
          <div className="relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search subjects by name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
            />
          </div>
        </div>

        {/* Request Button */}
        {selectedSubjects.length > 0 && (
          <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Ready to Request</h3>
                <p className="text-gray-400">{selectedSubjects.length} subjects selected</p>
              </div>
              <button
                onClick={handleRequestSubjects}
                disabled={requestLoading}
                className="px-8 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {requestLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Sending Request...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    Send Request
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Content based on active tab */}
        {activeTab === 'request' ? (
          /* Available Subjects */
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                  <BookIcon className="w-6 h-6 text-white" />
                </div>
                <span className="gradient-text">Available Subjects To Request({availableSubjects.length})</span>
              </h3>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400">Loading subjects...</p>
              </div>
            ) : availableSubjects.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookIcon className="w-8 h-8 text-green-400" />
                </div>
                <p className="text-gray-400 text-lg mb-2">No available subjects found</p>
                <p className="text-gray-500 text-sm">All subjects are already assigned to you or try adjusting your search</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {availableSubjects.map((subject, i) => (
                  <label
                    key={subject.id}
                    className="flex items-center gap-4 p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-all cursor-pointer animate-bounce-in border border-white/10 hover:border-green-500/30"
                    style={{ animationDelay: `${i * 0.02}s` }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedSubjects.includes(subject.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedSubjects([...selectedSubjects, subject.id]);
                        } else {
                          setSelectedSubjects(selectedSubjects.filter(id => id !== subject.id));
                        }
                      }}
                      className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div className="w-12 h-12 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      <BookIcon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="font-semibold text-white text-lg">{subject.name}</h4>
                        <span className="px-3 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg font-medium">
                          {subject.credits || 'N/A'} Credits
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <span>Code: {subject.code}</span>
                        {subject.description && <span>• {subject.description}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedSubjects.includes(subject.id) && (
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* My Requests */
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                  <PendingIcon className="w-6 h-6 text-white" />
                </div>
                <span className="gradient-text">My Subject Requests ({myRequests?.length || 0})</span>
              </h3>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400">Loading your requests...</p>
              </div>
            ) : !myRequests || myRequests.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <PendingIcon className="w-8 h-8 text-purple-400" />
                </div>
                <p className="text-gray-400 text-lg mb-2">No requests submitted yet</p>
                <p className="text-gray-500 text-sm">Switch to "Request Subjects" tab to submit your first request</p>
              </div>
            ) : (
              <div className="space-y-4">
                {myRequests.map((request, i) => (
                  <div
                    key={request.requestId}
                    className="glass-effect rounded-xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                    style={{ animationDelay: `${i * 0.02}s` }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-semibold text-white text-lg">Request #{request.requestId.slice(0, 8)}</h4>
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium ${request.status === 'pending' ? 'bg-orange-500/20 text-orange-300' :
                            request.status === 'approved' ? 'bg-green-500/20 text-green-300' :
                              'bg-red-500/20 text-red-300'
                            }`}>
                            {request.status.toUpperCase()}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-400 mb-3">
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6m-6 0l-2 2m8-2l2 2m-2-2v12a2 2 0 01-2 2H8a2 2 0 01-2-2V9" />
                            </svg>
                            <span>{new Date(request.requestedAt).toLocaleDateString()}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            <BookIcon className="w-4 h-4" />
                            <span>1 subject</span>
                          </div>
                        </div>

                        {request.message && (
                          <p className="text-sm text-gray-300 italic mb-3">"{request.message}"</p>
                        )}
                      </div>
                    </div>

                    {/* Requested Subjects */}
                    <div className="border-t border-white/10 pt-4">
                      <h5 className="text-sm font-medium text-gray-400 mb-3">Requested Subject:</h5>
                      <div className="flex flex-wrap gap-2">
                        {request.subject ? (
                          <div
                            className="flex items-center gap-2 px-3 py-2 bg-blue-500/20 text-blue-300 rounded-lg text-sm"
                          >
                            <BookIcon className="w-4 h-4" />
                            <span>{request.subject.name} ({request.subject.code})</span>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-sm">No subject specified</p>
                        )}
                      </div>
                    </div>

                    {/* Status Message */}
                    {request.status === 'approved' && (
                      <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                        <p className="text-green-400 text-sm">✅ Your request has been approved! The subjects should now appear in your teaching assignments.</p>
                      </div>
                    )}

                    {request.status === 'rejected' && (
                      <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-red-400 text-sm">❌ Your request was rejected. {request.rejectionReason && `Reason: ${request.rejectionReason}`}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default SubjectRequests;