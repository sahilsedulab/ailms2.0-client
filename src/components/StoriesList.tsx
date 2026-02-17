import React, { useState, useEffect } from 'react';
import { storyApi, type Story } from '../api/storyApi';
import { StoriesViewer } from './StoriesViewer';
import { CreateStory } from './CreateStory';
import { getStudentProfileById } from '../api/studentProfileApi';

interface StoriesListProps {
  profileId: string;
}

interface StoryWithProfile extends Story {
  authorName?: string;
  authorProfilePicture?: string;
}

export const StoriesList: React.FC<StoriesListProps> = ({ profileId }) => {
  const [stories, setStories] = useState<StoryWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStories = async () => {
    try {
      setLoading(true);
      const response = await storyApi.getAllStories(profileId);
      
      // Enhance stories with profile information
      const enhancedStories = await Promise.all(
        response.data.map(async (story) => {
          try {
            const profileResponse = await getStudentProfileById(story.studentProfileId);
            if (profileResponse.success && profileResponse.data) {
              const profile = profileResponse.data.profile;
              return {
                ...story,
                authorName: profile.user?.fullname || profile.username || 'Unknown User',
                authorProfilePicture: profile.profilePicture
              };
            }
          } catch (error) {
            console.error('Failed to fetch profile for story:', story.id);
          }
          return {
            ...story,
            authorName: 'Unknown User'
          };
        })
      );
      
      setStories(enhancedStories);
      setError(null);
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to fetch stories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStories();
  }, [profileId]);

  const handleStoryClick = (index: number) => {
    setSelectedStoryIndex(index);
  };

  const handleCloseViewer = () => {
    setSelectedStoryIndex(null);
  };

  const handleStoryCreated = () => {
    fetchStories(); // Refresh stories after creating a new one
  };

  // Group stories by user
  const groupedStories = stories.reduce((acc, story) => {
    const userId = story.studentProfileId;
    if (!acc[userId]) {
      acc[userId] = [];
    }
    acc[userId].push(story);
    return acc;
  }, {} as Record<string, StoryWithProfile[]>);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
        <div className="flex space-x-4 overflow-x-auto">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex-shrink-0">
              <div className="w-16 h-16 bg-gray-300 dark:bg-gray-600 rounded-full animate-pulse" />
              <div className="w-12 h-3 bg-gray-300 dark:bg-gray-600 rounded mt-2 mx-auto animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <CreateStory profileId={profileId} onStoryCreated={handleStoryCreated} />
      
      {Object.keys(groupedStories).length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Stories</h3>
          
          <div className="flex space-x-4 overflow-x-auto pb-2">
            {Object.entries(groupedStories).map(([userId, userStories]) => {
              const latestStory = userStories[0]; // Stories are ordered by createdAt DESC
              const storyIndex = stories.findIndex(s => s.id === latestStory.id);
              
              return (
                <div 
                  key={userId}
                  className="flex-shrink-0 cursor-pointer"
                  onClick={() => handleStoryClick(storyIndex)}
                >
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-r from-pink-500 to-purple-500">
                      <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-gray-800 p-0.5">
                        {latestStory.authorProfilePicture ? (
                          <img 
                            src={`${import.meta.env.VITE_API_URL}/${latestStory.authorProfilePicture}`}
                            alt="Profile"
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : latestStory.mediaType === 'image' ? (
                          <img 
                            src={`${import.meta.env.VITE_API_URL}/${latestStory.mediaUrl}`}
                            alt="Story"
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          <video 
                            src={`${import.meta.env.VITE_API_URL}/${latestStory.mediaUrl}`}
                            className="w-full h-full object-cover rounded-full"
                            muted
                          />
                        )}
                      </div>
                    </div>
                    
                    {userStories.length > 1 && (
                      <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                        {userStories.length}
                      </div>
                    )}
                  </div>
                  
                  <p className="text-xs text-center mt-2 text-gray-600 dark:text-gray-400 max-w-16 truncate">
                    {latestStory.authorName?.split(' ')[0] || 'User'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {selectedStoryIndex !== null && (
        <StoriesViewer 
          stories={stories}
          initialStoryIndex={selectedStoryIndex}
          onClose={handleCloseViewer}
        />
      )}
    </>
  );
};