import React, { useState, useRef } from 'react';
import { storyApi } from '../api/storyApi';
import { Toast } from './Toast';

interface CreateStoryProps {
  profileId: string;
  onStoryCreated?: () => void;
}

export const CreateStory: React.FC<CreateStoryProps> = ({ profileId, onStoryCreated }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setToast({ message: 'Please select an image or video file', type: 'error' });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setToast({ message: 'File size must be less than 10MB', type: 'error' });
      return;
    }

    setIsUploading(true);
    try {
      await storyApi.createStory(profileId, file);
      setToast({ message: 'Story created successfully!', type: 'success' });
      onStoryCreated?.();
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      setToast({ 
        message: error.response?.data?.message || 'Failed to create story', 
        type: 'error' 
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateStoryClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 transition-transform">
            <svg 
              className="w-6 h-6 text-white" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M12 4v16m8-8H4" 
              />
            </svg>
          </div>
          <button
            onClick={handleCreateStoryClick}
            disabled={isUploading}
            className="flex-1 text-left px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
          >
            {isUploading ? 'Uploading...' : 'Share your story...'}
          </button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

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