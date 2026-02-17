import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { storyApi, type StoryViewer } from '../api/storyApi';
import { getMyStudentProfile } from '../api/studentProfileApi';
import { FEATURES } from '../config/features';
import { StoryLikesModal } from './StoryLikesModal';

interface StoryWithProfile {
  id: string;
  studentProfileId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  expiresAt: string;
  createdAt: string;
  likesCount: number;
  authorName?: string;
  authorProfilePicture?: string;
}

interface StoriesViewerProps {
  stories: StoryWithProfile[];
  onClose: () => void;
  initialStoryIndex?: number;
  onAddStory?: () => void; // Callback to open story creator
}

export const StoriesViewer: React.FC<StoriesViewerProps> = ({ 
  stories, 
  onClose, 
  initialStoryIndex = 0,
  onAddStory
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialStoryIndex);
  const [progress, setProgress] = useState(0);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [mediaError, setMediaError] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState<StoryViewer[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);
  const [currentUserProfileId, setCurrentUserProfileId] = useState<string | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [likingInProgress, setLikingInProgress] = useState(false);
  // const [showLikes, setShowLikes] = useState(false);
  // const [likesCount, setLikesCount] = useState(story.likesCount || 0);
const [likesModalOpen, setLikesModalOpen] = useState(false);
const getLikeKey = (storyId: string, profileId: string) =>
  `story_like_${storyId}_${profileId}`;
  const currentStory = stories[currentIndex];
  const getStoredLikeState = (
  storyId: string,
  profileId: string
): boolean => {
  return localStorage.getItem(getLikeKey(storyId, profileId)) === 'liked';
};

const storeLikeState = (
  storyId: string,
  profileId: string,
  liked: boolean
): void => {
  localStorage.setItem(
    getLikeKey(storyId, profileId),
    liked ? 'liked' : 'unliked'
  );
};

  // Helper function to construct the correct media URL
  const getMediaUrl = (mediaUrl: string) => {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    
    // If the URL already starts with http, return as is
    if (mediaUrl.startsWith('http')) {
      return mediaUrl;
    }
    
    // Fix the path mismatch: backend returns 'uploads/stories/' but files are in 'uploads/story-media/'
    let correctedUrl = mediaUrl;
    if (mediaUrl.includes('uploads/stories/')) {
      correctedUrl = mediaUrl.replace('uploads/stories/', 'uploads/story-media/');
    }
    
    // If the URL starts with /, don't add another /
    if (correctedUrl.startsWith('/')) {
      return `${baseUrl}${correctedUrl}`;
    }
    
    // Otherwise, add / between base URL and media URL
    return `${baseUrl}/${correctedUrl}`;
  };

  // Get current user profile ID
  useEffect(() => {
    const fetchCurrentUserProfile = async () => {
      try {
        const result = await getMyStudentProfile();
        if (result.success && result.data) {
          setCurrentUserProfileId(result.data.profile.id);
        }
      } catch (error) {
        console.error('Error fetching current user profile:', error);
      }
    };
    fetchCurrentUserProfile();
  }, []);

  // Initialize likes count and check like status when story changes
//  useEffect(() => {
//   if (!currentStory || !currentUserProfileId) return;

//   const storedLiked = getStoredLikeState(
//     currentStory.id,
//     currentUserProfileId
//   );

//   setIsLiked(storedLiked);

//   // likesCount logic
//   if (storedLiked) {
//     setLikesCount(currentStory.likesCount ?? 1);
//   } else {
//     setLikesCount(0);
//   }
// }, [currentStory.id, currentUserProfileId]);

useEffect(() => {
  if (!currentStory || !currentUserProfileId) return;

  const storedLiked = getStoredLikeState(
    currentStory.id,
    currentUserProfileId
  );

  setIsLiked(storedLiked);

  // FIX: Always show total likes count, even if current user didn't like it
  setLikesCount(currentStory.likesCount ?? 0);
}, [currentStory.id, currentUserProfileId]);




const handleLikeToggle = async () => {
  if (!currentStory || !currentUserProfileId || likingInProgress) return;
  if (currentStory.studentProfileId === currentUserProfileId) return;

  setLikingInProgress(true);

  try {
    if (!isLiked) {
      // 🤍 → ❤️
      await storyApi.likeStory(currentStory.id, currentUserProfileId);
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
      storeLikeState(currentStory.id, currentUserProfileId, true);
    } else {
      // ❤️ → 🤍
      await storyApi.unlikeStory(currentStory.id, currentUserProfileId);
      setIsLiked(false);
      setLikesCount(0);
      storeLikeState(currentStory.id, currentUserProfileId, false);
    }
  } catch (error: any) {
    console.error('Like toggle failed', error);
  } finally {
    setLikingInProgress(false);
  }
};






  // Mark story as seen when viewed (optional feature)
  useEffect(() => {
    if (!currentStory || !currentUserProfileId) return;

    // Check if story tracking is enabled
    const isStoryTrackingEnabled = FEATURES.STORY_TRACKING;
    
    if (!isStoryTrackingEnabled) {
      console.log('Story tracking is disabled');
      return;
    }

    const markAsSeen = async () => {
      try {
        // Only attempt to mark as seen if it's not the user's own story
        if (currentStory.studentProfileId !== currentUserProfileId) {
          await storyApi.markStoryAsSeen(currentStory.id, currentUserProfileId);
          console.log('Story marked as seen:', currentStory.id);
        }
      } catch (error: any) {
        // Silently handle errors - this is a non-critical feature
        if (error.message?.includes('Cannot POST') || error.message?.includes('404')) {
          console.log('Story tracking backend not ready yet');
        } else {
          console.warn('Story viewing tracking error:', error.message);
        }
      }
    };

    // Mark as seen after 1 second of viewing
    const timer = setTimeout(markAsSeen, 1000);
    return () => clearTimeout(timer);
  }, [currentStory, currentUserProfileId]);

  useEffect(() => {
    if (!currentStory) return;

    // Reset loading and error states when story changes
    setMediaLoading(true);
    setMediaError(false);

    const duration = 5000; // 5 seconds per story
    const interval = 50; // Update every 50ms
    const increment = (interval / duration) * 100;

    setProgress(0);
    
    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          // Move to next story or close if last story
          if (currentIndex < stories.length - 1) {
            setCurrentIndex(currentIndex + 1);
          } else {
            onClose();
          }
          return 0;
        }
        return prev + increment;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [currentIndex, currentStory, stories.length, onClose]);

  const goToNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onClose();
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const fetchStoryViewers = async () => {
    if (!currentStory) return;
    
    // Check if story tracking is enabled
    const isStoryTrackingEnabled = FEATURES.STORY_TRACKING;
    
    if (!isStoryTrackingEnabled) {
      console.log('Story viewers feature is disabled');
      setViewers([]);
      setShowViewers(true);
      return;
    }
    
    setLoadingViewers(true);
    try {
      // We need the current user's profileId to call the API
      if (!currentUserProfileId) {
        throw new Error('Current user profile ID not available');
      }
      
      const result = await storyApi.getStoryViewers(currentStory.id, currentUserProfileId);
      setViewers(result.data || []);
      setShowViewers(true);
    } catch (error: any) {
      console.error('Error fetching story viewers:', error);
      
      // Show appropriate message based on error type
      if (error.message?.includes('Cannot POST') || error.message?.includes('404')) {
        console.log('Story viewers backend not ready yet');
      }
      
      // Show empty viewers list
      setViewers([]);
      setShowViewers(true);
    } finally {
      setLoadingViewers(false);
    }
  };

const handleShowLikes = () => {
  setLikesModalOpen(true);
};

  const isMyStory = currentUserProfileId && currentStory.studentProfileId === currentUserProfileId;

  if (!currentStory) return null;

  const viewerContent = (
    <div 
      className="fixed inset-0 bg-black flex items-center justify-center"
      style={{ zIndex: 999999 }}
    >
      {/* Progress bars */}
      <div className="absolute top-4 left-4 right-4 flex space-x-1 z-10">
        {stories.map((_, index) => (
          <div key={index} className="flex-1 h-1 bg-gray-600 rounded">
            <div 
              className="h-full bg-white rounded transition-all duration-100"
              style={{ 
                width: index < currentIndex ? '100%' : 
                       index === currentIndex ? `${progress}%` : '0%' 
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-8 left-4 right-4 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          {currentStory.authorProfilePicture ? (
            <img 
              src={`${import.meta.env.VITE_API_URL}/${currentStory.authorProfilePicture}`}
              alt="Profile"
              className="w-12 h-12 rounded-full object-cover border-3 border-white shadow-lg"
            />
          ) : (
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center border-3 border-white shadow-lg">
              <span className="text-white text-lg font-bold">
                {currentStory.authorName?.[0] || 'U'}
              </span>
            </div>
          )}
          <div>
            <p className="text-white font-bold text-base" style={{ color: '#FFFFFF' }}>
              {currentStory.authorName || 'Unknown User'}
            </p>
            <p className="text-white text-xs font-medium" style={{ color: '#FFFFFF' }}>
              {new Date(currentStory.createdAt).toLocaleTimeString()}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Add Story button - only show for user's own stories */}
          {isMyStory && (
            <>
              {/* Likes count display (clickable) */}
              {likesCount > 0 && (
                <button
                  onClick={handleShowLikes}
                  className="flex items-center space-x-2 hover:opacity-80 rounded-full px-4 py-2 font-semibold transition-all duration-200 shadow-lg"
                  style={{ color: '#FFFFFF' }}
                >
                  <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  <span className="text-sm font-bold">{likesCount}</span>
                </button>
              )}

              {/* Viewers button - only show for user's own stories */}
              <button
                onClick={fetchStoryViewers}
                disabled={loadingViewers}
                className="flex items-center space-x-2 hover:opacity-80 rounded-full px-4 py-2 font-semibold transition-all duration-200 shadow-lg disabled:opacity-60"
                style={{ color: '#FFFFFF' }}
                title="View story viewers"
              >
                {loadingViewers ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <span className="text-sm font-bold">Viewers</span>
                  </>
                )}
              </button>
            </>
          )}
          
          <button 
            onClick={onClose}
            className="hover:opacity-80 transition-opacity p-2 rounded-full shadow-lg"
            style={{ color: '#FFFFFF' }}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Story content */}
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Loading indicator */}
        {mediaLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
            <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {/* Error fallback */}
        {mediaError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
            <div className="text-center text-white">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <p className="text-lg font-medium">Failed to load story</p>
              <p className="text-sm text-gray-300 mt-2">The media could not be displayed</p>
            </div>
          </div>
        )}

        {currentStory.mediaType === 'image' ? (
          <img 
            src={getMediaUrl(currentStory.mediaUrl)}
            alt="Story"
            className="max-w-full max-h-full object-contain"
            onError={() => {
              setMediaError(true);
              setMediaLoading(false);
            }}
            onLoad={() => {
              setMediaLoading(false);
              setMediaError(false);
            }}
          />
        ) : (
          <video 
            src={getMediaUrl(currentStory.mediaUrl)}
            className="max-w-full max-h-full object-contain"
            autoPlay
            muted
            onEnded={goToNext}
            onError={() => {
              setMediaError(true);
              setMediaLoading(false);
            }}
            onLoadedData={() => {
              setMediaLoading(false);
              setMediaError(false);
            }}
          />
        )}

        {/* Navigation areas */}
        <button 
          onClick={goToPrevious}
          className="absolute left-0 top-0 w-1/3 h-full bg-transparent"
          disabled={currentIndex === 0}
        />
        <button 
          onClick={goToNext}
          className="absolute right-0 top-0 w-1/3 h-full bg-transparent"
        />

        {/* Bottom actions */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center space-x-4">
          {/* Like button - only show for other people's stories */}
          {!isMyStory && (
            <div className="flex items-center space-x-2">
              <button
                onClick={handleLikeToggle}
                disabled={likingInProgress}
                className={`flex items-center space-x-2 backdrop-blur-sm rounded-full px-4 py-2 transition-all duration-200 group shadow-lg border ${
                  isLiked 
                    ? 'bg-red-500/80 hover:bg-red-600/80 text-white border-red-400/50' 
                    : 'bg-black/40 hover:bg-black/60 text-white border-white/20'
                }`}
              >
                {likingInProgress ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <svg 
                    className={`w-5 h-5 transition-transform duration-200 ${isLiked ? 'scale-110' : 'group-hover:scale-110'}`} 
                    fill={isLiked ? "currentColor" : "none"} 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                )}
              </button>
            </div>
          )}

          {/* Actions for own stories */}
          {isMyStory && (
            <>
              {/* Likes count display for own stories */}
              {likesCount > 0 && (
                <button
                  onClick={handleShowLikes}
                  className="flex items-center space-x-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 text-white transition-all duration-200 border border-white/20"
                >
                  <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  <span className="text-sm font-medium">{likesCount}</span>
                </button>
              )}

              {/* Add Story Button */}
              {onAddStory && (
                <button
                  onClick={() => {
                    onClose();
                    onAddStory();
                  }}
                  className="flex items-center space-x-2 bg-blue-500/80 hover:bg-blue-600/80 backdrop-blur-sm rounded-full px-4 py-2 text-white transition-all duration-200 group shadow-lg border border-blue-400/50"
                >
                  <svg className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-sm font-medium">Add Story</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Story Viewers Modal */}
      {showViewers && (
        <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center z-20">
          <div className="bg-white rounded-lg max-w-md w-full mx-4 max-h-96 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Story Viewers ({viewers.length})
              </h3>
              <button
                onClick={() => setShowViewers(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Viewers List */}
            <div className="max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-purple-500 scrollbar-track-gray-100 hover:scrollbar-thumb-purple-600">
              {viewers.length > 0 ? (
                <div className="p-4 space-y-3">
                  {viewers.map((viewer) => (
                    <div key={viewer.id} className="flex items-center space-x-3">
                      {viewer.viewer.profilePicture ? (
                        <img
                          src={`${import.meta.env.VITE_API_URL}/${viewer.viewer.profilePicture}`}
                          alt="Viewer"
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold">
                          {(viewer.viewer.user?.fullname || viewer.viewer.username || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-gray-900 font-medium text-sm">
                          {viewer.viewer.user?.fullname || viewer.viewer.username || 'Unknown User'}
                        </p>
                        <p className="text-gray-500 text-xs">
                          @{viewer.viewer.username || 'unknown'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-500 text-xs">
                          {new Date(viewer.seenAt).toLocaleDateString()}
                        </p>
                        <p className="text-gray-400 text-xs">
                          {new Date(viewer.seenAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </div>
                  <h4 className="text-gray-900 font-medium mb-1">No viewers yet</h4>
                  <p className="text-gray-500 text-sm">When people view your story, they'll appear here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Story Likes Modal */}
     {currentStory && (
  <StoryLikesModal
    storyId={currentStory.id}
    isOpen={likesModalOpen}
    onClose={() => setLikesModalOpen(false)}
  />
)}


    
    </div>
  );

  return createPortal(viewerContent, document.body);
};