import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { storyApi, type StoryViewer } from '../api/storyApi';
import { FEATURES } from '../config/features';

interface StoryViewersModalProps {
  storyId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const StoryViewersModal: React.FC<StoryViewersModalProps> = ({
  storyId,
  isOpen,
  onClose
}) => {
  const [viewers, setViewers] = useState<StoryViewer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && storyId) {
      fetchViewers();
    }
  }, [isOpen, storyId]);

  const fetchViewers = async () => {
    setLoading(true);
    setError(null);
    
    // Check if story tracking is enabled
    const isStoryTrackingEnabled = FEATURES.STORY_TRACKING;
    
    if (!isStoryTrackingEnabled) {
      setError('Story viewers feature is currently disabled');
      setLoading(false);
      return;
    }
    
    try {
      // We need the current user's profileId to call the API
      // For now, we'll get it from localStorage or make an API call
      const currentUserResult = await import('../api/studentProfileApi').then(module => module.getMyStudentProfile());
      if (!currentUserResult.success || !currentUserResult.data) {
        throw new Error('Failed to get current user profile');
      }
      
      const currentUserProfileId = currentUserResult.data.profile.id;
      const result = await storyApi.getStoryViewers(storyId, currentUserProfileId);
      setViewers(result.data || []);
    } catch (error: any) {
      console.error('Error fetching story viewers:', error);
      if (error.message?.includes('Cannot POST') || error.message?.includes('404') || error.message?.includes('Cannot GET')) {
        setError('Story viewers feature is not ready yet. Backend endpoints are being set up.');
      } else {
        setError('Failed to load viewers. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full max-h-[80vh] sm:max-h-96 overflow-hidden shadow-2xl transform transition-all duration-300">
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900">
              Story Viewers
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded-full flex items-center justify-center text-gray-600 hover:text-gray-800 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-gray-500">Loading viewers...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h4 className="text-gray-900 font-medium mb-1">Error loading viewers</h4>
              <p className="text-gray-500 text-sm mb-4">{error}</p>
              <button
                onClick={fetchViewers}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
              >
                Try Again
              </button>
            </div>
          ) : viewers.length > 0 ? (
            <div className="p-4 sm:p-6">
              <div className="mb-4 p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-100">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-700">
                    {viewers.length} {viewers.length === 1 ? 'person has' : 'people have'} viewed your story
                  </p>
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-gray-500">Live</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                {viewers.map((viewer, index) => (
                  <div 
                    key={viewer.id} 
                    className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer group"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="relative">
                      {viewer.viewer.profilePicture ? (
                        <img
                          src={`${import.meta.env.VITE_API_URL}/${viewer.viewer.profilePicture}`}
                          alt="Viewer"
                          className="w-12 h-12 rounded-full object-cover border-2 border-gray-200 group-hover:border-purple-300 transition-colors"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold group-hover:scale-105 transition-transform">
                          {(viewer.viewer.user?.fullname || viewer.viewer.username || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-900 font-semibold truncate group-hover:text-purple-700 transition-colors">
                        {viewer.viewer.user?.fullname || viewer.viewer.username || 'Unknown User'}
                      </p>
                      <p className="text-gray-500 text-sm truncate">
                        @{viewer.viewer.username || 'unknown'}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-gray-500 text-xs">
                        {new Date(viewer.seenAt).toLocaleDateString()}
                      </p>
                      <p className="text-gray-400 text-xs">
                        {new Date(viewer.seenAt).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 sm:p-12 text-center">
              <div className="relative w-20 h-20 mx-auto mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full animate-pulse"></div>
                <div className="relative w-full h-full bg-gradient-to-r from-purple-200 to-pink-200 rounded-full flex items-center justify-center">
                  <svg className="w-10 h-10 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
              </div>
              <h4 className="text-gray-900 font-bold text-lg mb-2">No viewers yet</h4>
              <p className="text-gray-500 text-sm max-w-xs mx-auto">
                When people view your story, you'll see them here. Share your story to get more views!
              </p>
              <div className="mt-6 flex items-center justify-center space-x-2 text-xs text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Viewers will appear in real-time</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};