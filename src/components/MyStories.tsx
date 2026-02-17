import React, { useState, useEffect } from 'react';
import { storyApi, type Story } from '../api/storyApi';
import { Toast } from './Toast';

interface MyStoriesProps {
  profileId: string;
}

export const MyStories: React.FC<MyStoriesProps> = ({ profileId }) => {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchMyStories = async () => {
    try {
      setLoading(true);
      // Note: This would need a different endpoint to get current user's stories
      // For now, we'll use the existing endpoint and filter
      const response = await storyApi.getAllStories(profileId);
      const myStories = response.data.filter(story => story.studentProfileId === profileId);
      setStories(myStories);
    } catch (error: any) {
      console.error('Failed to fetch my stories:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyStories();
  }, [profileId]);

  const handleDeleteStory = async (storyId: string) => {
    try {
      await storyApi.deleteStory(storyId);
      setStories(prev => prev.filter(story => story.id !== storyId));
      setToast({ message: 'Story deleted successfully!', type: 'success' });
    } catch (error: any) {
      setToast({ 
        message: error.response?.data?.message || 'Failed to delete story', 
        type: 'error' 
      });
    }
  };

  const isExpired = (expiresAt: string) => {
    return new Date(expiresAt) < new Date();
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">My Stories</h3>
        <div className="flex space-x-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="w-20 h-20 bg-gray-300 dark:bg-gray-600 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">My Stories</h3>
        
        {stories.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {stories.map((story) => (
              <div key={story.id} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                  {story.mediaType === 'image' ? (
                    <img 
                      src={`${import.meta.env.VITE_API_URL}/${story.mediaUrl}`}
                      alt="My Story"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <video 
                      src={`${import.meta.env.VITE_API_URL}/${story.mediaUrl}`}
                      className="w-full h-full object-cover"
                      muted
                    />
                  )}
                  
                  {/* Overlay with actions */}
                  <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => handleDeleteStory(story.id)}
                      className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                  
                  {/* Status indicator */}
                  <div className="absolute top-2 right-2">
                    {isExpired(story.expiresAt) ? (
                      <div className="bg-gray-500 text-white text-xs px-2 py-1 rounded">
                        Expired
                      </div>
                    ) : (
                      <div className="bg-green-500 text-white text-xs px-2 py-1 rounded">
                        Active
                      </div>
                    )}
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                  {new Date(story.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <p className="text-gray-500 dark:text-gray-400">No stories yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500">Share your first story to get started!</p>
          </div>
        )}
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