import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { AssignmentIcon, CalendarIcon, ClockIcon, CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { studyMaterialApi } from '../../../api/studyMaterialApi';
import { assignmentSubmissionApi } from '../../../api/assignmentSubmissionApi';
import type { StudyMaterial } from '../../../api/studyMaterialApi';
import type { AssignmentSubmission } from '../../../api/assignmentSubmissionApi';
import AssignmentSubmissionModal from '../../../components/AssignmentSubmissionModal';
import { getFileUrl, downloadFile, viewFile } from '../../../utils/fileUtils';
import { formatNumber } from '@/utils/numberUtils';
import AlertModal from '../../../components/AlertModal';

interface Assignment extends StudyMaterial {
  course: string;
  courseCode: string;
  status: 'pending' | 'submitted' | 'graded' | 'late' | 'resubmitted';
  grade?: number;
  submission?: AssignmentSubmission;
  isFromStudyMaterial?: boolean;
}

const StudentAssignments: React.FC = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [_submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // First fetch submissions
      const submissionsData = await fetchSubmissions();
      // Then fetch assignments with submissions data
      await fetchAssignments(submissionsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (): Promise<AssignmentSubmission[]> => {
    try {
      const response = await assignmentSubmissionApi.getMySubmissions();
      const submissionsData = Array.isArray(response.data) ? response.data : [];
      setSubmissions(submissionsData);
      return submissionsData;
    } catch (error) {
      console.error('Error fetching submissions:', error);
      setSubmissions([]);
      return [];
    }
  };

  const fetchAssignments = async (submissionsData: AssignmentSubmission[]) => {
    try {
      // Get student's enrolled course ID
      let courseId = localStorage.getItem('course_id') || '';
      
      // If courseId is not in localStorage, fetch from user profile
      if (!courseId) {
        try {
          const { getMyProfile } = await import('../../../api/userApi');
          const response = await getMyProfile();
          if (response.success && response.data?.courseId) {
            courseId = response.data.courseId;
            localStorage.setItem('course_id', courseId);
          }
        } catch (error) {
          console.error('Error fetching user course ID:', error);
        }
      }

      // Fetch subjects for the student's enrolled course only
      const { getSubjectsByCourse } = await import('../../../api/organizationApi');
      const subjectsResponse = await getSubjectsByCourse(courseId);
      const subjectsData = subjectsResponse.success ? subjectsResponse.subjects : [];

      // Fetch assignments from study materials for each subject
      const studyMaterialAssignments: Assignment[] = [];
      
      for (const subject of subjectsData || []) {
        try {
          const response = await studyMaterialApi.getMaterials({
            subjectId: subject.id,
            type: 'assignment'
          });
          
          const materials = Array.isArray(response.data) ? response.data : [];
          
          // Convert study materials to assignments
          const subjectAssignments = materials.map((material: StudyMaterial) => {
            // Find submission for this assignment using the passed submissionsData
            const submission = submissionsData.find((sub: AssignmentSubmission) => sub.assignmentId === material.id);
            
            let status: 'pending' | 'submitted' | 'graded' | 'late' | 'resubmitted' = 'pending';
            let grade: number | undefined;
            
            if (submission) {
              status = submission.status as 'pending' | 'submitted' | 'graded' | 'late' | 'resubmitted';
              // Only calculate grade if marks are actually assigned (graded)
              if (submission.marks !== undefined && submission.marks !== null && 
                  submission.totalMarks !== undefined && submission.totalMarks !== null && 
                  submission.totalMarks > 0) {
                grade = Math.round((submission.marks / submission.totalMarks) * 100);
              }
            }
            
            return {
              ...material,
              course: subject.name,
              courseCode: subject.code,
              status,
              grade,
              submission,
              isFromStudyMaterial: true
            } as Assignment;
          });
          
          studyMaterialAssignments.push(...subjectAssignments);
        } catch (error) {
          console.error(`Error fetching assignments for subject ${subject.name}:`, error);
        }
      }

      // Set only dynamic assignments from API
      setAssignments(studyMaterialAssignments);
    } catch (error) {
      console.error('Error fetching assignments:', error);
      // Fallback to empty array
      setAssignments([]);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'from-orange-500 to-red-500';
      case 'submitted': return 'from-blue-500 to-cyan-500';
      case 'resubmitted': return 'from-purple-500 to-pink-500';
      case 'graded': return 'from-green-500 to-emerald-500';
      case 'late': return 'from-red-600 to-orange-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'submitted': return 'Submitted';
      case 'resubmitted': return 'Resubmitted';
      case 'graded': return 'Graded';
      case 'late': return 'Late';
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDaysUntilDue = (dateString: string) => {
    const due = new Date(dateString);
    const now = new Date();
    const diff = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const handleSubmitAssignment = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setShowSubmissionModal(true);
  };

  const handleResubmitAssignment = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setShowSubmissionModal(true);
  };

  const handleSubmissionSuccess = () => {
    loadData(); // Reload all data after submission
  };

  const handleViewSubmission = async (assignment: Assignment) => {
    if (assignment.submission) {
      try {
        await assignmentSubmissionApi.viewSubmissionFile(assignment.submission);
      } catch (error: any) {
        setAlertModal({
          isOpen: true,
          message: `Failed to open submission file: ${error.message}`,
          type: 'error'
        });
      }
    }
  };

  const handleDownloadSubmission = async (assignment: Assignment) => {
    if (assignment.submission) {
      try {
        await assignmentSubmissionApi.downloadSubmissionFile(
          assignment.submission, 
          `${assignment.title}-submission`
        );
      } catch (error: any) {
        setAlertModal({
          isOpen: true,
          message: `Failed to download submission file: ${error.message}`,
          type: 'error'
        });
      }
    }
  };

  const pendingCount = assignments.filter((a: Assignment) => a.status === 'pending').length;
  const submittedCount = assignments.filter((a: Assignment) => a.status === 'submitted' || a.status === 'resubmitted').length;
  const gradedCount = assignments.filter((a: Assignment) => a.status === 'graded').length;

  const handleViewAssignment = async (assignment: Assignment) => {
    if (assignment.fileUrl) {
      try {
        const fileUrl = getFileUrl(assignment.fileUrl);
        await viewFile(fileUrl);
      } catch (error: any) {
        console.error('View error:', error);
        setAlertModal({
          isOpen: true,
          message: `Failed to open file: ${error.message}`,
          type: 'error'
        });
      }
    }
  };

  const handleDownloadAssignment = async (assignment: Assignment) => {
    if (assignment.fileUrl) {
      try {
        const fileUrl = getFileUrl(assignment.fileUrl);
        await downloadFile(fileUrl, assignment.title);
      } catch (error: any) {
        console.error('Download error:', error);
        setAlertModal({
          isOpen: true,
          message: `Failed to download file: ${error.message}`,
          type: 'error'
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10">
        <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Assignments</h1>
        <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>View and submit your assignments</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        {[
          { title: 'Pending', value: formatNumber(pendingCount), gradient: 'from-orange-500 to-red-500', Icon: ClockIcon },
          { title: 'Submitted', value: formatNumber(submittedCount), gradient: 'from-blue-500 to-cyan-500', Icon: AssignmentIcon },
          { title: 'Graded', value: formatNumber(gradedCount), gradient: 'from-green-500 to-emerald-500', Icon: CheckCircleIcon },
        ].map((stat, index) => (
          <div
            key={stat.title}
            className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
            <div className="relative">
              <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg mb-4 group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                <stat.Icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Assignments List */}
      <div className="relative z-10 space-y-4">
        {assignments.map((assignment, index) => {
          const daysUntilDue = assignment.dueDate ? getDaysUntilDue(assignment.dueDate) : null;
          const isOverdue = daysUntilDue !== null && daysUntilDue < 0 && assignment.status === 'pending';
          
          return (
            <div
              key={assignment.id}
              className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl animate-fade-in cursor-pointer"
              style={{ animationDelay: `${0.3 + index * 0.1}s` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
              
              <div className="relative">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-10 h-10 bg-gradient-to-r ${getStatusColor(assignment.status)} rounded-lg flex items-center justify-center shadow-lg`}>
                        <AssignmentIcon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                          {assignment.title}
                        </h3>
                        <p className="text-sm text-purple-400 font-mono">
                          {assignment.courseCode} - {assignment.course}
                        </p>
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm mb-4 ml-13">
                      {assignment.description}
                      {assignment.isFromStudyMaterial && assignment.fileUrl && (
                        <span className="block text-xs text-cyan-400 mt-1">
                          📎 Assignment file available for download
                        </span>
                      )}
                      {assignment.totalMarks && (
                        <span className="block text-xs text-yellow-400 mt-1">
                          📊 Total Marks: {assignment.totalMarks}
                        </span>
                      )}
                    </p>
                  </div>
                  
                  <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r ${getStatusColor(assignment.status)} text-white font-semibold text-sm shadow-lg whitespace-nowrap`}>
                    {getStatusText(assignment.status)}
                    {assignment.grade !== undefined && !isNaN(assignment.grade) && ` - ${assignment.grade}%`}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <div className="flex items-center gap-4">
                    {assignment.dueDate && (
                      <div className="flex items-center gap-2 text-gray-400">
                        <CalendarIcon className="w-4 h-4" />
                        <span className="text-sm">Due: {formatDate(assignment.dueDate)}</span>
                      </div>
                    )}
                    {assignment.status === 'pending' && daysUntilDue !== null && (
                      <div className={`flex items-center gap-2 ${isOverdue ? 'text-red-400' : 'text-yellow-400'}`}>
                        <ClockIcon className="w-4 h-4" />
                        <span className="text-sm font-semibold">
                          {isOverdue 
                            ? `Overdue by ${Math.abs(daysUntilDue)} days` 
                            : daysUntilDue === 0 
                              ? 'Due today!' 
                              : `${daysUntilDue} days left`
                          }
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {assignment.status === 'pending' && (
                      <>
                        {assignment.isFromStudyMaterial && assignment.fileUrl && (
                          <>
                            <button 
                              onClick={() => handleViewAssignment(assignment)}
                              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition-all duration-300 hover:scale-105"
                            >
                              📄 View Assignment
                            </button>
                            <button 
                              onClick={() => handleDownloadAssignment(assignment)}
                              className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 hover:scale-105"
                            >
                              📥 Download
                            </button>
                          </>
                        )}
                        {assignment.acceptingSubmissions !== 0 && (
                          <button 
                            onClick={() => handleSubmitAssignment(assignment)}
                            className="px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105"
                          >
                            Submit Assignment
                          </button>
                        )}
                        {assignment.acceptingSubmissions === 0 && (
                          <span className="px-4 py-2 bg-gray-600 text-gray-300 text-sm font-semibold rounded-lg">
                            Submissions Closed
                          </span>
                        )}
                      </>
                    )}
                    {(assignment.status === 'submitted' || assignment.status === 'resubmitted') && (
                      <>
                        <button 
                          onClick={() => handleViewSubmission(assignment)}
                          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition-all duration-300 hover:scale-105"
                        >
                          View Submission
                        </button>
                        <button 
                          onClick={() => handleDownloadSubmission(assignment)}
                          className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 hover:scale-105"
                        >
                          Download Submission
                        </button>
                        {assignment.acceptingSubmissions !== 0 && (
                          <button 
                            onClick={() => handleResubmitAssignment(assignment)}
                            className="px-4 py-2 bg-gradient-to-r from-orange-600 to-yellow-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-300 hover:scale-105"
                          >
                            🔄 Resubmit
                          </button>
                        )}
                      </>
                    )}
                    {assignment.status === 'graded' && (
                      <>
                        <button 
                          onClick={() => handleViewSubmission(assignment)}
                          className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 hover:scale-105"
                        >
                          View Feedback
                        </button>
                        {assignment.submission?.feedback && (
                          <div className="text-xs text-gray-400 max-w-xs">
                            <strong>Feedback:</strong> {assignment.submission.feedback}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Assignment Submission Modal */}
      {selectedAssignment && (
        <AssignmentSubmissionModal
          assignment={selectedAssignment}
          isOpen={showSubmissionModal}
          onClose={() => {
            setShowSubmissionModal(false);
            setSelectedAssignment(null);
          }}
          onSubmissionSuccess={handleSubmissionSuccess}
          existingSubmission={selectedAssignment.submission ? {
            id: selectedAssignment.submission.id,
            status: selectedAssignment.submission.status,
            fileUrl: selectedAssignment.submission.fileUrl,
            submittedAt: selectedAssignment.submission.submittedAt
          } : undefined}
        />
      )}

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
};

export default StudentAssignments;