import React, { useState } from 'react';
import type { StudyMaterial } from '../api/studyMaterialApi';
import { studyMaterialApi } from '../api/studyMaterialApi';
import AssignmentSubmissionsManager from './AssignmentSubmissionsManager';
import FileViewerModal from './FileViewerModal';
import { getFileUrl, downloadFile } from '../utils/fileUtils';
import AlertModal from './AlertModal';
import ConfirmationModal from './ConfirmationModal';

interface StudyMaterialCardProps {
  material: StudyMaterial;
  onDelete: (id: string) => void;
  icon: string;
  isStudent?: boolean;
}

const StudyMaterialCard: React.FC<StudyMaterialCardProps> = ({
  material,
  onDelete,
  icon,
  isStudent = false
}) => {
  const [showActions, setShowActions] = useState(false);
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean; message: string; onConfirm: () => void }>({
    isOpen: false,
    message: '',
    onConfirm: () => {}
  });
  const [showFileViewer, setShowFileViewer] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'syllabus': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400';
      case 'assignment': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400';
      case 'note': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case 'pyq': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'video': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'syllabus': return 'Syllabus';
      case 'assignment': return 'Assignment';
      case 'note': return 'Notes';
      case 'pyq': return 'PYQ';
      case 'video': return 'Video';
      default: return type;
    }
  };

  const handleDownload = async () => {
    try {
      const fileUrl = getFileUrl(material.fileUrl);
      const filename = material.title || 'download';
      
      await downloadFile(fileUrl, filename);
    } catch (error: any) {
      console.error('Download error:', error);
      setAlertModal({
        isOpen: true,
        message: `Failed to download file: ${error.message}`,
        type: 'error'
      });
    }
  };

  const handleToggleSubmissions = async () => {
    if (material.type !== 'assignment') return;
    
    try {
      const newStatus = material.acceptingSubmissions === 1 ? 0 : 1;
      await studyMaterialApi.toggleAssignmentSubmissions(material.id, newStatus === 1);
      
      // Update local state
      material.acceptingSubmissions = newStatus;
      setShowActions(false);
      
      setAlertModal({
        isOpen: true,
        message: `Assignment submissions ${newStatus === 1 ? 'opened' : 'closed'} successfully!`,
        type: 'success'
      });
    } catch (error: any) {
      console.error('Toggle submissions error:', error);
      setAlertModal({
        isOpen: true,
        message: error.message || 'Failed to toggle submissions',
        type: 'error'
      });
    }
  };

  const handleViewSubmissions = () => {
    setShowSubmissionsModal(true);
    setShowActions(false);
  };

  const handleView = async () => {
    try {
      // Handle video materials differently
      if (material.type === 'video') {
        // For video materials, open YouTube URL directly
        if (material.fileUrl.includes('youtube.com') || material.fileUrl.includes('youtu.be')) {
          window.open(material.fileUrl, '_blank');
          return;
        }
      }
      
      // For PDF files, open in FileViewerModal
      setShowFileViewer(true);
    } catch (error: any) {
      console.error('View error:', error);
      setAlertModal({
        isOpen: true,
        message: `Failed to open file: ${error.message}`,
        type: 'error'
      });
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200 dark:border-gray-700">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{icon}</span>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white text-lg line-clamp-2">
                {material.title}
              </h3>
              <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-1 ${getTypeColor(material.type)}`}>
                {getTypeLabel(material.type)}
              </span>
            </div>
          </div>
          
          {/* Actions Menu */}
          {!isStudent && (
            <div className="relative">
              <button
                onClick={() => setShowActions(!showActions)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              
              {showActions && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg z-10 border border-gray-200 dark:border-gray-600">
                  <div className="py-1">
                    <button
                      onClick={handleView}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                    >
                      {material.type === 'video' ? '📺 Watch' : '👁️ View'}
                    </button>
                    {material.type !== 'video' && (
                      <button
                        onClick={handleDownload}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                      >
                        📥 Download
                      </button>
                    )}
                    {material.type === 'assignment' && (
                      <>
                        <button
                          onClick={handleViewSubmissions}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                        >
                          📋 View Submissions
                        </button>
                        <button
                          onClick={handleToggleSubmissions}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                        >
                          {material.acceptingSubmissions === 1 ? '🔒 Close Submissions' : '🔓 Open Submissions'}
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        onDelete(material.id);
                        setShowActions(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-600"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        {material.description && (
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-3">
            {material.description}
          </p>
        )}

        {/* Subject Info and Academic Context */}
        <div className="mb-4 flex flex-wrap gap-2">
          {material.subjectName && (
            <span className="inline-block bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded text-sm">
              📚 {material.subjectName}
            </span>
          )}
          {material.year && (
            <span className="inline-block bg-blue-100 dark:bg-blue-700 text-blue-700 dark:text-blue-300 px-2 py-1 rounded text-sm">
              🎓 Year {material.year}
            </span>
          )}
          {material.semester && (
            <span className="inline-block bg-green-100 dark:bg-green-700 text-green-700 dark:text-green-300 px-2 py-1 rounded text-sm">
              📅 Sem {material.semester}
            </span>
          )}
          {material.division && material.division.length > 0 && (
            <span className="inline-block bg-purple-100 dark:bg-purple-700 text-purple-700 dark:text-purple-300 px-2 py-1 rounded text-sm">
              🏫 Div {material.division.join(', ')}
            </span>
          )}
        </div>

        {/* Assignment-specific info */}
        {material.type === 'assignment' && (
          <div className="mb-4 space-y-2">
            {material.dueDate && (
              <div className="flex items-center gap-2 text-sm">
                <span>📅</span>
                <span className="text-gray-600 dark:text-gray-400">
                  Due: {new Date(material.dueDate).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            )}
            {material.totalMarks && (
              <div className="flex items-center gap-2 text-sm">
                <span>📊</span>
                <span className="text-gray-600 dark:text-gray-400">
                  Total Marks: {material.totalMarks}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <span>📝</span>
              <span className={`font-medium ${
                material.acceptingSubmissions === 1 
                  ? 'text-green-600 dark:text-green-400' 
                  : 'text-red-600 dark:text-red-400'
              }`}>
                Submissions: {material.acceptingSubmissions === 1 ? 'Open' : 'Closed'}
              </span>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 pt-4 border-t border-gray-200 dark:border-gray-600">
          <div className="flex items-center gap-2">
            <span>👤</span>
            <span>
              {material.uploadedBy 
                ? `${material.uploadedBy.fullname} `
                : 'Unknown'
              }
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span>📅</span>
            <span>{formatDate(material.createdAt)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={handleView}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              material.type === 'video' 
                ? 'bg-red-600 hover:bg-red-700 text-white' 
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {material.type === 'video' ? '📺 Watch' : '👁️ View'}
          </button>
          {material.type !== 'video' && (
            <button
              onClick={handleDownload}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              📥 Download
            </button>
          )}
          {material.type === 'assignment' && !isStudent && (
            <button
              onClick={handleViewSubmissions}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              📋 Submissions
            </button>
          )}
        </div>
      </div>

      {/* Click outside to close actions menu */}
      {showActions && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowActions(false)}
        />
      )}

      {/* Assignment Submissions Modal */}
      {material.type === 'assignment' && showSubmissionsModal && (
        <AssignmentSubmissionsManager
          assignment={material}
          isOpen={showSubmissionsModal}
          onClose={() => setShowSubmissionsModal(false)}
        />
      )}

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={() => {
          confirmModal.onConfirm();
          setConfirmModal({ ...confirmModal, isOpen: false });
        }}
        title="Download File"
        message={confirmModal.message}
        confirmText="Download"
        cancelText="Cancel"
      />

      {/* File Viewer Modal */}
      {showFileViewer && (
        <FileViewerModal
          isOpen={showFileViewer}
          onClose={() => setShowFileViewer(false)}
          fileUrl={getFileUrl(material.fileUrl)}
          fileName={material.title || 'study_material'}
        />
      )}
    </div>
  );
};

export default StudyMaterialCard;