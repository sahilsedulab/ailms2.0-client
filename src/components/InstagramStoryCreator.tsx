import React, { useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { storyApi } from '../api/storyApi';
import { Toast } from './Toast';

interface InstagramStoryCreatorProps {
  profileId: string;
  isOpen: boolean;
  onClose: () => void;
  onStoryCreated?: () => void;
  onUploadStart?: () => void;
}

export const InstagramStoryCreator: React.FC<InstagramStoryCreatorProps> = ({
  profileId,
  isOpen,
  onClose,
  onStoryCreated,
  onUploadStart
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type - ONLY IMAGES
    if (!file.type.startsWith('image/')) {
      setToast({ message: 'Please select an image file', type: 'error' });
      return;
    }

    // Validate file size (max 10MB for images)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setToast({ 
        message: 'File size must be less than 10MB', 
        type: 'error' 
      });
      return;
    }

    setSelectedFile(file);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }, []);

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    onUploadStart?.(); // Notify parent that upload started
    
    try {
      await storyApi.createStory(profileId, selectedFile);
      setToast({ message: 'Story shared successfully!', type: 'success' });
      
      // Close modal first, then trigger refresh
      handleClose();
      
      // Small delay to ensure modal closes before refresh
      setTimeout(() => {
        onStoryCreated?.();
      }, 100);
      
    } catch (error: any) {
      console.error('Story upload error:', error);
      setToast({ 
        message: error.message || 'Failed to share story', 
        type: 'error' 
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const openFileSelector = () => {
    fileInputRef.current?.click();
  };

  if (!isOpen) return null;

const modalContent = (
  <div
    className="fixed inset-0 
               bg-black/40 dark:bg-black/80
               backdrop-blur-sm 
               flex items-center justify-center"
    style={{ zIndex: 999999 }}
  >
    <div className="bg-white dark:bg-[#050815]
                    border border-gray-200 dark:border-white/5
                    rounded-3xl max-w-xl w-full mx-4 max-h-[90vh]
                    shadow-2xl flex flex-col overflow-hidden">

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 
                      border-b border-gray-200 dark:border-white/5">
        <div className="w-8 h-8" />
        <div className="text-center">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Create Story
          </h2>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
            Share a photo that disappears in 24 hours.
          </p>
        </div>
        <button
          onClick={handleClose}
          className="w-8 h-8 rounded-full 
                     bg-gray-100 dark:bg-white/5
                     hover:bg-gray-200 dark:hover:bg-white/10
                     flex items-center justify-center 
                     text-gray-600 dark:text-gray-400
                     hover:text-gray-900 dark:hover:text-white
                     transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6 flex-1 overflow-y-auto">

        {!selectedFile ? (
          /* File Selection */
          <div className="text-center py-10">

            {/* <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-500 
                            rounded-3xl flex items-center justify-center 
                            mx-auto mb-6 shadow-lg shadow-pink-500/40">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 4v16m8-8H4" />
              </svg>
            </div> */}

            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Share a moment
            </h3>

            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Choose a photo to share with your followers.
            </p>

            <div className="space-y-3">
              <button
                onClick={openFileSelector}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-500 
                           text-white py-3 px-6 rounded-2xl text-sm font-medium
                           hover:from-pink-600 hover:to-purple-600 
                           transition-all duration-200 transform hover:scale-[1.02]"
              >
                Choose from Gallery
              </button>

              {/* <div className="flex items-center space-x-4">
                <div className="flex-1 h-px bg-gray-300 dark:bg-gray-700"></div>
                <span className="text-sm text-gray-500 dark:text-gray-400">or</span>
                <div className="flex-1 h-px bg-gray-300 dark:bg-gray-700"></div>
              </div> */}

              {/* <button
                onClick={openFileSelector}
                className="w-full border-2 border-dashed 
                           border-gray-300 dark:border-gray-600
                           text-gray-600 dark:text-gray-400
                           py-8 px-6 rounded-2xl
                           hover:border-purple-500 
                           hover:text-purple-600 dark:hover:text-purple-300
                           transition-colors"
              >
                Drag and drop files here
              </button> */}
            </div>
          </div>
        ) : (
          /* Preview Section */
          <div className="space-y-4">

            <div className="relative aspect-[9/16] 
                            bg-gray-100 dark:bg-black
                            rounded-2xl overflow-hidden 
                            mx-auto max-w-sm">
              <img
                src={previewUrl!}
                alt="Story preview"
                className="w-full h-full object-cover"
              />
            </div>

            {/* File Info */}
            {/* <div className="bg-gray-100 dark:bg-white/5 
                            rounded-2xl p-3 
                            border border-gray-200 dark:border-white/5">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-500 
                                rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
              </div>
            </div> */}

            {/* Buttons */}
            <div className="flex space-x-3 pt-1">
              <button
                onClick={openFileSelector}
                className="flex-1 
                           bg-gray-200 dark:bg-white/5
                           text-gray-800 dark:text-gray-200
                           py-3 px-4 rounded-2xl text-sm font-medium
                           hover:bg-gray-300 dark:hover:bg-white/10
                           transition-colors"
              >
                Choose Different
              </button>

              <button
                onClick={handleUpload}
                disabled={isUploading}
                className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 
                           text-white py-3 px-4 rounded-2xl text-sm font-medium
                           hover:from-pink-600 hover:to-purple-600
                           transition-all duration-200 transform hover:scale-[1.02]
                           disabled:opacity-50 disabled:transform-none"
              >
                {isUploading ? "Sharing..." : "Share Story"}
              </button>
            </div>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  </div>
);

  return (
    <>
      {createPortal(modalContent, document.body)}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
};