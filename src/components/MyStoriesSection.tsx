import React, { useState, useEffect } from 'react';
import { storyApi, type Story } from '../api/storyApi';
import { getMyStudentProfile } from '../api/studentProfileApi';
import { StoriesViewer } from './StoriesViewer';
import { StoryViewersModal } from './StoryViewersModal';
import { FEATURES } from '../config/features';

interface StoryWithProfile extends Story {
  authorName?: string;
  authorProfilePicture?: string;
}

interface MyStoriesSectionProps {
  profileId: string;
}

export const MyStoriesSection: React.FC<MyStoriesSectionProps> = ({ profileId }) => {
  const [myStories, setMyStories] = useState<StoryWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [selectedStoryForViewers, setSelectedStoryForViewers] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchMyStories = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get current user profile
      const currentUserResult = await getMyStudentProfile();
      if (!currentUserResult.success || !currentUserResult.data) {
        throw new Error('Failed to get current user profile');
      }

      const currentUser = currentUserResult.data.profile;

      // Get all stories and filter for current user
      const response = await storyApi.getAllStories(profileId);
      const allStories = response.data;
      
      // Filter only current user's stories
      const userStories = allStories.filter(story => story.studentProfileId === profileId);
      
      // Enhance with profile information
      const enhancedStories = userStories.map(story => ({
        ...story,
        authorName: currentUser.user?.fullname || currentUser.username || 'You',
        authorProfilePicture: currentUser.profilePicture
      }));

      setMyStories(enhancedStories);
    } catch (error) {
      console.error('Error fetching my stories:', error);
      setError('Failed to load your stories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profileId) {
      fetchMyStories();
    }
  }, [profileId]);

  const handleStoryClick = (index: number) => {
    setSelectedStoryIndex(index);
  };

  const handleCloseViewer = () => {
    setSelectedStoryIndex(null);
  };

  const handleViewersClick = (storyId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent story viewer from opening
    setSelectedStoryForViewers(storyId);
  };

  const handleCloseViewersModal = () => {
    setSelectedStoryForViewers(null);
  };

  if (loading) {
    return (
      <div className="glass-effect rounded-2xl p-6 border border-white/10 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">My Stories</h3>
        </div>
        <div className="flex space-x-4 overflow-x-auto">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex-shrink-0">
              <div className="w-16 h-16 bg-gray-600 rounded-full animate-pulse" />
              <div className="w-12 h-3 bg-gray-600 rounded mt-2 mx-auto animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-effect rounded-2xl p-6 border border-white/10 mb-6">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={fetchMyStories}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (myStories.length === 0) {
    return (
      <div className="glass-effect rounded-2xl p-6 border border-white/10 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">My Stories</h3>
        </div>
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gradient-to-r from-purple-500/20 to-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <h4 className="text-white font-semibold mb-2">No stories yet</h4>
          <p className="text-gray-400 text-sm">Create your first story to see who views it!</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="glass-effect rounded-2xl p-6 border border-white/10 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            My Stories
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">{myStories.length} active</span>
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Live tracking"></div>
          </div>
        </div>
        
        <div className="flex space-x-4 overflow-x-auto pb-2">
          {myStories.map((story, index) => (
            <div 
              key={story.id}
              className="flex-shrink-0 cursor-pointer group"
            >
              <div className="relative">
                {/* Story Thumbnail */}
                <div 
                  className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-r from-purple-500 to-cyan-500 group-hover:from-purple-400 group-hover:to-cyan-400 transition-all duration-300"
                  onClick={() => handleStoryClick(index)}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-white p-0.5">
                    {story.mediaType === 'image' ? (
                      <img 
                        src={`${import.meta.env.VITE_API_URL}/${story.mediaUrl}`}
                        alt="My Story"
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <video 
                        src={`${import.meta.env.VITE_API_URL}/${story.mediaUrl}`}
                        className="w-full h-full object-cover rounded-full"
                        muted
                      />
                    )}
                  </div>
                </div>

                {/* Viewers Button - Only show if story tracking is enabled */}
                {FEATURES.STORY_TRACKING && (
                  <button
                    onClick={(e) => handleViewersClick(story.id, e)}
                    className="absolute -bottom-1 -right-1 w-7 h-7 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110"
                    title="View story viewers"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                )}

                {/* Story Age Indicator */}
                <div className="absolute -top-1 -left-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                </div>
              </div>
              
              <p className="text-xs text-center mt-2 text-gray-400 max-w-16 truncate">
                {new Date(story.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 p-3 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 rounded-lg border border-purple-500/20">
          <div className="flex items-center justify-center gap-2 text-xs text-gray-300">
            <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Click story to view • Click 👁️ to see viewers</span>
          </div>
        </div>
      </div>

      {/* Stories Viewer */}
      {selectedStoryIndex !== null && (
        <StoriesViewer 
          stories={myStories}
          initialStoryIndex={selectedStoryIndex}
          onClose={handleCloseViewer}
        />
      )}

      {/* Story Viewers Modal */}
      {selectedStoryForViewers && (
        <StoryViewersModal
          storyId={selectedStoryForViewers}
          isOpen={!!selectedStoryForViewers}
          onClose={handleCloseViewersModal}
        />
      )}
    </>
  );
};