import React, { useState } from 'react';
import { assignmentSubmissionApi } from '../api/assignmentSubmissionApi';
import type { StudyMaterial } from '../api/studyMaterialApi';
import AlertModal from './AlertModal';

interface AssignmentSubmissionModalProps {
  assignment: StudyMaterial;
  isOpen: boolean;
  onClose: () => void;
  onSubmissionSuccess: () => void;
  existingSubmission?: {
    id: string;
    status: string;
    fileUrl?: string;
    submittedAt?: string;
  };
}

const AssignmentSubmissionModal: React.FC<AssignmentSubmissionModalProps> = ({
  assignment,
  isOpen,
  onClose,
  onSubmissionSuccess,
  existingSubmission
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });

  const isResubmit = !!existingSubmission;
  const canResubmit = existingSubmission?.status !== 'graded';

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      setAlertModal({
        isOpen: true,
        message: 'Please select a file to submit',
        type: 'warning'
      });
      return;
    }

    if (isResubmit && !canResubmit) {
      setAlertModal({
        isOpen: true,
        message: 'Cannot resubmit: Assignment has already been graded',
        type: 'error'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (isResubmit && existingSubmission) {
        // Resubmit existing assignment
        await assignmentSubmissionApi.resubmitAssignment(
          existingSubmission.id,
          file,
          comments.trim() || undefined
        );
        
        setAlertModal({
          isOpen: true,
          message: 'Assignment resubmitted successfully!',
          type: 'success'
        });
      } else {
        // New submission
        await assignmentSubmissionApi.submitAssignment(file, {
          assignmentId: assignment.id,
          comments: comments.trim() || undefined
        });
        
        setAlertModal({
          isOpen: true,
          message: 'Assignment submitted successfully!',
          type: 'success'
        });
      }
      
      // Wait a moment before closing to show success message
      setTimeout(() => {
        onSubmissionSuccess();
        onClose();
        
        // Reset form
        setFile(null);
        setComments('');
      }, 1500);
    } catch (error: any) {
      console.error('Submission error:', error);
      
      // Handle 409 conflict error
      if (error.status === 409 || error.message?.includes('already submitted')) {
        setAlertModal({
          isOpen: true,
          message: 'You have already submitted this assignment. Please use the resubmit option.',
          type: 'error'
        });
      } else {
        setAlertModal({
          isOpen: true,
          message: error.message || 'Failed to submit assignment. Please try again.',
          type: 'error'
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isOverdue = assignment.dueDate && new Date() > new Date(assignment.dueDate);
  const daysUntilDue = assignment.dueDate 
    ? Math.ceil((new Date(assignment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-theme-secondary backdrop-blur-xl rounded-2xl border border-white/10 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {isResubmit ? 'Resubmit Assignment' : 'Submit Assignment'}
              </h2>
              <h3 className="text-lg text-purple-400 font-semibold">{assignment.title}</h3>
              {isResubmit && existingSubmission && (
                <div className="text-sm text-cyan-400 mt-1">
                  Previously submitted on {new Date(existingSubmission.submittedAt || '').toLocaleDateString()}
                </div>
              )}
              {assignment.dueDate && (
                <div className={`text-sm mt-1 ${isOverdue ? 'text-red-400' : daysUntilDue && daysUntilDue <= 1 ? 'text-yellow-400' : 'text-gray-400'}`}>
                  Due: {new Date(assignment.dueDate).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                  {isOverdue && <span className="font-semibold"> (Overdue)</span>}
                  {!isOverdue && daysUntilDue !== null && (
                    <span className="ml-2">
                      ({daysUntilDue === 0 ? 'Due today!' : `${daysUntilDue} days left`})
                    </span>
                  )}
                </div>
              )}
              {assignment.totalMarks && (
                <div className="text-sm text-gray-400 mt-1">
                  Total Marks: {assignment.totalMarks}
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors p-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Assignment Description */}
          {assignment.description && (
            <div className="mb-6 p-4 bg-theme-secondary rounded-lg border border-white/10">
              <h4 className="text-sm font-semibold text-gray-300 mb-2">Assignment Description:</h4>
              <p className="text-gray-400 text-sm">{assignment.description}</p>
            </div>
          )}

          {/* Warning for overdue */}
          {isOverdue && (
            <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-red-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span className="font-semibold">Late Submission Warning</span>
              </div>
              <p className="text-red-400 text-sm mt-1">
                This assignment is past its due date. Your submission will be marked as late.
              </p>
            </div>
          )}

          {/* Resubmit info */}
          {isResubmit && (
            <div className="mb-6 p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-blue-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-semibold">Resubmission</span>
              </div>
              <p className="text-blue-300 text-sm mt-1">
                {canResubmit 
                  ? 'You are updating your previous submission. The new file will replace your old submission.'
                  : 'This assignment has been graded and cannot be resubmitted.'
                }
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Upload Your Assignment File *
              </label>
              <div
                className={`relative border-2 border-dashed rounded-lg p-6 transition-all duration-300 ${
                  dragActive
                    ? 'border-purple-500 bg-purple-500/10'
                    : file
                    ? 'border-green-500 bg-green-500/10'
                    : 'border-gray-600 hover:border-purple-500 hover:bg-purple-500/5'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  accept=".pdf,.doc,.docx,.txt,.zip,.rar"
                />
                
                {file ? (
                  <div className="text-center">
                    <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <p className="text-green-400 font-semibold">{file.name}</p>
                    <p className="text-gray-400 text-sm">{formatFileSize(file.size)}</p>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="mt-2 text-red-400 hover:text-red-300 text-sm underline"
                    >
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="w-12 h-12 bg-gray-700 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <p className="text-gray-300 font-medium mb-1">
                      Drop your file here or click to browse
                    </p>
                    <p className="text-gray-500 text-sm">
                      Supported formats: PDF, DOC, DOCX, TXT, ZIP, RAR
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Comments */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Comments (Optional)
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 bg-theme-secondary border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                placeholder="Add any comments or notes about your submission..."
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 text-gray-400 hover:text-white transition-colors"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!file || isSubmitting || (isResubmit && !canResubmit)}
                className="px-8 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    {isResubmit ? 'Resubmitting...' : 'Submitting...'}
                  </div>
                ) : (
                  isResubmit ? 'Resubmit Assignment' : 'Submit Assignment'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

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

export default AssignmentSubmissionModal;