import React, { useState, useEffect } from 'react';
import { assignmentSubmissionApi } from '../api/assignmentSubmissionApi';
import type { AssignmentSubmission, SubmissionStats } from '../api/assignmentSubmissionApi';
import type { StudyMaterial } from '../api/studyMaterialApi';
import AlertModal from './AlertModal';
import FileViewerModal from './FileViewerModal';

interface AssignmentSubmissionsManagerProps {
  assignment: StudyMaterial;
  isOpen: boolean;
  onClose: () => void;
}

const AssignmentSubmissionsManager: React.FC<AssignmentSubmissionsManagerProps> = ({
  assignment,
  isOpen,
  onClose
}) => {
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [stats, setStats] = useState<SubmissionStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmission | null>(null);
  const [gradeForm, setGradeForm] = useState({
    marks: '',
    totalMarks: assignment.totalMarks?.toString() || '',
    feedback: ''
  });
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [showFileViewer, setShowFileViewer] = useState(false);
  const [viewingSubmission, setViewingSubmission] = useState<AssignmentSubmission | null>(null);

  useEffect(() => {
    if (isOpen && assignment.id) {
      fetchSubmissions();
    }
  }, [isOpen, assignment.id]);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const response = await assignmentSubmissionApi.getAssignmentSubmissions(assignment.id);
      const submissionsData = Array.isArray(response.data) ? response.data : [];
      setSubmissions(submissionsData);
      setStats(response.stats || null);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      setSubmissions([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const handleGradeSubmission = (submission: AssignmentSubmission) => {
    setSelectedSubmission(submission);
    setGradeForm({
      marks: submission.marks?.toString() || '',
      totalMarks: submission.totalMarks?.toString() || assignment.totalMarks?.toString() || '',
      feedback: submission.feedback || ''
    });
    setShowGradeModal(true);
  };

  const handleSubmitGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;

    const marks = parseFloat(gradeForm.marks);
    const totalMarks = parseFloat(gradeForm.totalMarks);

    if (isNaN(marks) || isNaN(totalMarks)) {
      setAlertModal({
        isOpen: true,
        message: 'Please enter valid marks',
        type: 'warning'
      });
      return;
    }

    if (marks < 0 || marks > totalMarks) {
      setAlertModal({
        isOpen: true,
        message: 'Marks must be between 0 and total marks',
        type: 'warning'
      });
      return;
    }

    try {
      await assignmentSubmissionApi.gradeSubmission(selectedSubmission.id, {
        marks,
        totalMarks,
        feedback: gradeForm.feedback.trim() || undefined
      });

      setAlertModal({
        isOpen: true,
        message: 'Assignment graded successfully!',
        type: 'success'
      });
      setShowGradeModal(false);
      setSelectedSubmission(null);
      fetchSubmissions();
    } catch (error: any) {
      console.error('Grading error:', error);
      setAlertModal({
        isOpen: true,
        message: error.message || 'Failed to grade assignment',
        type: 'error'
      });
    }
  };

  const handleViewSubmission = async (submission: AssignmentSubmission) => {
    try {
      // await assignmentSubmissionApi.viewSubmissionFile(submission);
      setViewingSubmission(submission);
      setShowFileViewer(true);
    } catch (error: any) {
      setAlertModal({
        isOpen: true,
        message: `Failed to open submission file: ${error.message}`,
        type: 'error'
      });
    }
  };

  const handleDownloadSubmission = async (submission: AssignmentSubmission) => {
    try {
      const studentName = submission.student?.fullname || 'student';
      const fileName = studentName.replace(/\s+/g, '_'); // Replace spaces with underscores
      await assignmentSubmissionApi.downloadSubmissionFile(
        submission, 
        `${assignment.title}_${fileName}_submission`
      );
    } catch (error: any) {
      setAlertModal({
        isOpen: true,
        message: `Failed to download submission file: ${error.message}`,
        type: 'error'
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'resubmitted': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'graded': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'late': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Assignment Submissions
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {assignment.title}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {stats.submittedCount}
                </div>
                <div className="text-sm text-blue-600 dark:text-blue-400">Submitted</div>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {stats.pendingCount}
                </div>
                <div className="text-sm text-yellow-600 dark:text-yellow-400">Pending</div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {stats.gradedCount}
                </div>
                <div className="text-sm text-green-600 dark:text-green-400">Graded</div>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {stats.lateSubmissions}
                </div>
                <div className="text-sm text-red-600 dark:text-red-400">Late</div>
              </div>
              {stats.averageMarks !== undefined && (
                <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {stats.averageMarks.toFixed(1)}%
                  </div>
                  <div className="text-sm text-purple-600 dark:text-purple-400">Average</div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : submissions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                No Submissions Yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Students haven't submitted any assignments yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div
                  key={submission.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          {submission.student?.fullname?.[0] || 'S'}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {submission.student?.fullname || 'Unknown Student'}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {submission.student?.email}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(submission.status)}`}>
                      {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <span className="text-sm text-gray-600 dark:text-gray-400">Submitted:</span>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {formatDate(submission.submittedAt)}
                      </p>
                    </div>
                    {submission.status === 'graded' && submission.marks !== undefined && (
                      <div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">Grade:</span>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {submission.marks}/{submission.totalMarks} 
                          ({Math.round((submission.marks / (submission.totalMarks || 1)) * 100)}%)
                        </p>
                      </div>
                    )}
                  </div>

                  {submission.comments && (
                    <div className="mb-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Student Comments:</span>
                      <p className="text-gray-900 dark:text-white mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded">
                        {submission.comments}
                      </p>
                    </div>
                  )}

                  {submission.feedback && (
                    <div className="mb-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Your Feedback:</span>
                      <p className="text-gray-900 dark:text-white mt-1 p-2 bg-green-50 dark:bg-green-900/20 rounded">
                        {submission.feedback}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleViewSubmission(submission)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      View File
                    </button>
                    <button
                      onClick={() => handleDownloadSubmission(submission)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      Download
                    </button>
                    <button
                      onClick={() => handleGradeSubmission(submission)}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      {submission.status === 'graded' ? 'Update Grade' : 'Grade'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Grade Modal */}
      {showGradeModal && selectedSubmission && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-60 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Grade Assignment
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Student: {selectedSubmission.student?.fullname}
              </p>

              <form onSubmit={handleSubmitGrade} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Marks Obtained *
                    </label>
                    <input
                      type="number"
                      value={gradeForm.marks}
                      onChange={(e) => setGradeForm(prev => ({ ...prev, marks: e.target.value }))}
                      min="0"
                      step="0.5"
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Total Marks *
                    </label>
                    <input
                      type="number"
                      value={gradeForm.totalMarks}
                      onChange={(e) => setGradeForm(prev => ({ ...prev, totalMarks: e.target.value }))}
                      min="1"
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Feedback (Optional)
                  </label>
                  <textarea
                    value={gradeForm.feedback}
                    onChange={(e) => setGradeForm(prev => ({ ...prev, feedback: e.target.value }))}
                    rows={4}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 resize-none"
                    placeholder="Provide feedback to the student..."
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowGradeModal(false);
                      setSelectedSubmission(null);
                    }}
                    className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors"
                  >
                    Submit Grade
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />

      {/* File Viewer Modal */}
      {viewingSubmission && (
        <FileViewerModal
          isOpen={showFileViewer}
          onClose={() => {
            setShowFileViewer(false);
            setViewingSubmission(null);
          }}
          fileUrl={assignmentSubmissionApi.getFileUrl(viewingSubmission.fileUrl)}
          fileName={`${viewingSubmission.student?.fullname || 'student'}_submission`}
        />
      )}
    </div>
  );
};

export default AssignmentSubmissionsManager;