import { useState, useEffect } from 'react';
import { addChild, getMyChildren, removeChild, getApprovedChildren } from '../../../api/parentApi';
import type { ChildLink, ApprovedChild } from '../../../api/parentApi';
import { FloatingParticles } from '../../../components/FloatingParticles';

type RelationshipType = 'father' | 'mother' | 'guardian';

const ManageChildren = () => {
  const [childEmail, setChildEmail] = useState('');
  const [relationshipType, setRelationshipType] = useState<RelationshipType | ''>('');
  const [pendingChildren, setPendingChildren] = useState<ChildLink[]>([]);
  const [approvedChildren, setApprovedChildren] = useState<ApprovedChild[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    try {
      setIsLoadingData(true);
      const [pendingResponse, approvedResponse] = await Promise.all([
        getMyChildren(),
        getApprovedChildren()
      ]);
      
      setPendingChildren(pendingResponse.children || []);
      setApprovedChildren(approvedResponse.children || []);
    } catch (error: any) {
      console.error('Error fetching children:', error);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!childEmail.trim()) {
      setIsSuccess(false);
      setModalMessage('Please enter a valid email address');
      setShowModal(true);
      return;
    }

    if (!relationshipType) {
      setIsSuccess(false);
      setModalMessage('Please select your relationship type');
      setShowModal(true);
      return;
    }

    setIsLoading(true);

    try {
      const response = await addChild(childEmail, relationshipType);
      
      if (response.success) {
        setIsSuccess(true);
        setModalMessage(response.message || 'Child added successfully! Awaiting approval from HOD and student.');
        setShowModal(true);
        setChildEmail('');
        setRelationshipType('');
        fetchChildren();
      } else {
        setIsSuccess(false);
        setModalMessage(response.error || 'Failed to add child. Please try again.');
        setShowModal(true);
      }
    } catch (error: any) {
      setIsSuccess(false);
      setModalMessage('An unexpected error occurred. Please try again.');
      setShowModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveChild = async (linkId: string) => {
    if (!confirm('Are you sure you want to remove this child link?')) return;

    try {
      const response = await removeChild(linkId);
      
      if (response.success) {
        setIsSuccess(true);
        setModalMessage(response.message || 'Child link removed successfully');
        setShowModal(true);
        fetchChildren();
      } else {
        setIsSuccess(false);
        setModalMessage(response.error || 'Failed to remove child link');
        setShowModal(true);
      }
    } catch (error: any) {
      setIsSuccess(false);
      setModalMessage('An unexpected error occurred. Please try again.');
      setShowModal(true);
    }
  };

  const getStatusBadge = (child: ChildLink) => {
    if (child.isRejected) {
      return <span className="px-3 py-1 rounded-lg text-xs font-bold bg-red-500/20 text-red-400">Rejected</span>;
    }
    if (child.status === 'fully_approved') {
      return <span className="px-3 py-1 rounded-lg text-xs font-bold bg-green-500/20 text-green-400">Approved</span>;
    }
    if (child.status === 'hod_approved') {
      return <span className="px-3 py-1 rounded-lg text-xs font-bold bg-yellow-500/20 text-yellow-400">Awaiting Student</span>;
    }
    return <span className="px-3 py-1 rounded-lg text-xs font-bold bg-blue-500/20 text-blue-400">Awaiting HOD</span>;
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Modal */}
     {/* Modal */}
{showModal && (
  <div className="fixed inset-0 
                  bg-black/40 dark:bg-black/80 
                  backdrop-blur-sm 
                  flex items-center justify-center 
                  z-50 p-4">
    
    <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black
                    border border-gray-200 dark:border-gray-800
                    rounded-2xl p-8 max-w-lg w-full 
                    shadow-2xl">

      <div className="text-center">

        {/* Icon */}
        <div
          className={`w-16 h-16 bg-gradient-to-r ${
            isSuccess
              ? "from-green-500 to-emerald-500"
              : "from-red-500 to-pink-500"
          } rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}
        >
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {isSuccess ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            )}
          </svg>
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          {isSuccess ? "Success!" : "Error"}
        </h3>

        {/* Message */}
        <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm leading-relaxed">
          {modalMessage}
        </p>

        {/* Button */}
        <button
          onClick={() => setShowModal(false)}
          className={`px-8 py-3 
                     bg-gradient-to-r ${
                       isSuccess
                         ? "from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                         : "from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700"
                     }
                     text-white font-semibold rounded-xl 
                     shadow-lg transition-all`}
        >
          Close
        </button>

      </div>
    </div>
  </div>
)}


      {/* Add Child Form */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-bounce-in">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <svg className="w-6 h-6 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          Add Child
        </h2>
        
        <form onSubmit={handleAddChild} className="space-y-4">
          {/* Relationship Type Selection */}
          <div>
            <label className="block mb-3 text-sm font-bold text-gray-300 flex items-center gap-2">
              <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              I am the child's <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setRelationshipType('father')}
                className={`relative px-4 py-4 rounded-xl border-2 transition-all font-semibold ${
                  relationshipType === 'father'
                    ? 'bg-pink-500/20 border-pink-500 text-white shadow-lg shadow-pink-500/20'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:border-pink-500/50 hover:text-white'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-sm">Father</span>
                </div>
                {relationshipType === 'father' && (
                  <div className="absolute top-2 right-2">
                    <svg className="w-5 h-5 text-pink-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setRelationshipType('mother')}
                className={`relative px-4 py-4 rounded-xl border-2 transition-all font-semibold ${
                  relationshipType === 'mother'
                    ? 'bg-pink-500/20 border-pink-500 text-white shadow-lg shadow-pink-500/20'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:border-pink-500/50 hover:text-white'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-sm">Mother</span>
                </div>
                {relationshipType === 'mother' && (
                  <div className="absolute top-2 right-2">
                    <svg className="w-5 h-5 text-pink-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setRelationshipType('guardian')}
                className={`relative px-4 py-4 rounded-xl border-2 transition-all font-semibold ${
                  relationshipType === 'guardian'
                    ? 'bg-pink-500/20 border-pink-500 text-white shadow-lg shadow-pink-500/20'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:border-pink-500/50 hover:text-white'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <span className="text-sm">Guardian</span>
                </div>
                {relationshipType === 'guardian' && (
                  <div className="absolute top-2 right-2">
                    <svg className="w-5 h-5 text-pink-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* Email Input */}
          <div className="flex gap-4">
            <input
              type="email"
              value={childEmail}
              onChange={(e) => setChildEmail(e.target.value)}
              placeholder="Enter child's email address"
              className="flex-1 px-4 py-3 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-pink-500 focus:ring-4 focus:ring-pink-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
              required
            />
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-3 bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold rounded-xl hover:from-pink-700 hover:to-rose-700 focus:outline-none focus:ring-4 focus:ring-pink-500/50 transition-all shadow-lg hover:shadow-pink-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Adding...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add Child
                </>
              )}
            </button>
          </div>
        </form>
        
        <p className="mt-4 text-sm text-gray-400">
          Select your relationship and enter your child's registered email. The request will be sent to their HOD and the student for approval.
        </p>
      </div>

      {/* Approved Children */}
      {approvedChildren.length > 0 && (
        <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Approved Children ({approvedChildren.length})
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {approvedChildren.map((child) => (
              <div
                key={child.id}
                className="group p-5 glass-effect rounded-xl border border-white/10 hover:border-green-500/50 transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-lg">
                        {child.fullname.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{child.fullname}</h3>
                      <p className="text-xs text-gray-400">{child.email}</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-green-500/20 text-green-400">
                    Active
                  </span>
                </div>
                <div className="space-y-1 text-sm">
                  <p className="text-gray-400">Year: <span className="text-white">{child.year}</span></p>
                  <p className="text-gray-400">Mobile: <span className="text-white">{child.mobileNumber}</span></p>
                  <p className="text-gray-400 text-xs">Approved: {new Date(child.linkApprovedAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rejected Children */}
      {pendingChildren.filter(child => child.isRejected).length > 0 && (
        <div className="relative z-10 glass-effect rounded-2xl p-6 border border-red-500/30 bg-red-500/5 animate-fade-in">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Rejected Requests ({pendingChildren.filter(child => child.isRejected).length})
          </h2>
          
          <div className="space-y-4">
            {pendingChildren.filter(child => child.isRejected).map((child) => (
              <div
                key={child.id}
                className="group p-5 bg-red-500/5 rounded-xl border border-red-500/20 hover:border-red-500/30 transition-all duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold">
                          {child.studentName ? child.studentName.charAt(0).toUpperCase() : '?'}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-semibold">{child.studentName || 'Unknown'}</h3>
                        <p className="text-xs text-gray-400">{child.studentEmail}</p>
                      </div>
                      <span className="px-3 py-1 rounded-lg text-xs font-bold bg-red-500/20 text-red-400">
                        Rejected by HOD
                      </span>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-xs text-red-400 font-semibold mb-1">Rejection Reason:</p>
                        <p className="text-sm text-gray-300">{child.rejectionReason || 'No reason provided'}</p>
                      </div>
                      <p className="text-xs text-gray-500">
                        Requested: {new Date(child.createdAt).toLocaleDateString()}
                        {child.hodApprovedAt && ` • Rejected: ${new Date(child.hodApprovedAt).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleRemoveChild(child.id)}
                    className="ml-4 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                    title="Remove rejected request"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Children */}
      {pendingChildren.filter(child => child.status !== 'fully_approved' && !child.isRejected).length > 0 && (
        <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Pending Approvals ({pendingChildren.filter(child => child.status !== 'fully_approved' && !child.isRejected).length})
          </h2>
          
          <div className="space-y-4">
            {pendingChildren.filter(child => child.status !== 'fully_approved' && !child.isRejected).map((child) => (
              <div
                key={child.id}
                className="group p-5 glass-effect rounded-xl border border-white/10 hover:border-yellow-500/50 transition-all duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold">
                          {child.studentName ? child.studentName.charAt(0).toUpperCase() : '?'}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-semibold">{child.studentName || 'Unknown'}</h3>
                        <p className="text-xs text-gray-400">{child.studentEmail}</p>
                      </div>
                      {getStatusBadge(child)}
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <svg className={`w-4 h-4 ${child.isStudentApproved ? 'text-green-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={child.isStudentApproved ? "M5 13l4 4L19 7" : "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"} />
                        </svg>
                        <span className={child.isStudentApproved ? 'text-green-400' : 'text-gray-400'}>
                          Step 1: Student Approval {child.isStudentApproved ? '✓' : '(Pending)'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className={`w-4 h-4 ${child.isHodApproved ? 'text-green-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={child.isHodApproved ? "M5 13l4 4L19 7" : "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"} />
                        </svg>
                        <span className={child.isHodApproved ? 'text-green-400' : 'text-gray-400'}>
                          Step 2: HOD Approval {child.isHodApproved ? '✓' : '(Pending)'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">Requested: {new Date(child.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleRemoveChild(child.id)}
                    className="ml-4 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                    title="Remove request"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoadingData && pendingChildren.length === 0 && approvedChildren.length === 0 && (
        <div className="relative z-10 glass-effect rounded-2xl p-12 border border-white/10 text-center animate-fade-in">
          <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No Children Added Yet</h3>
          <p className="text-gray-400">Add your child's email above to get started</p>
        </div>
      )}

      {/* Loading State */}
      {isLoadingData && (
        <div className="relative z-10 glass-effect rounded-2xl p-12 border border-white/10 text-center">
          <svg className="animate-spin h-12 w-12 text-pink-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-400">Loading children...</p>
        </div>
      )}
    </div>
  );
};

export default ManageChildren;
