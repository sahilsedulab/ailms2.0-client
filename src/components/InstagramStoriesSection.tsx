import React, { useState, useEffect } from 'react';
import { storyApi, type Story } from '../api/storyApi';
import { getMyStudentProfile, getStudentProfileById } from '../api/studentProfileApi';
import { StoriesViewer } from './StoriesViewer';
import { InstagramStoryCreator } from './InstagramStoryCreator';

interface StoryWithProfile extends Story {
  authorName?: string;
  authorProfilePicture?: string;
}

interface InstagramStoriesSectionProps {
  profileId: string;
}

export const InstagramStoriesSection: React.FC<InstagramStoriesSectionProps> = ({ profileId }) => {
  const [stories, setStories] = useState<StoryWithProfile[]>([]);
  const [myStories, setMyStories] = useState<StoryWithProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadingStory, setIsUploadingStory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch current logged-in user
  const fetchCurrentUser = async () => {
    try {
      const response = await getMyStudentProfile();
      if (response.success && response.data) {
        setCurrentUser(response.data.profile);
      }
    } catch (err) {
      console.error('Failed to fetch current user:', err);
    }
  };

  // Fetch all stories
  const fetchStories = async () => {
    try {
      setLoading(true);
      
      // Get stories from people you follow
      const followedStoriesResponse = await storyApi.getAllStories(profileId);
      const followedUsersStories = followedStoriesResponse.data;

      // Get your own stories using the new backend API
      let myStoriesData: Story[] = [];
      try {
        const myStoriesResponse = await storyApi.getMyStories(profileId);
        myStoriesData = myStoriesResponse.data;
        console.log('My stories loaded:', myStoriesData.length);
      } catch (error) {
        console.error('Error loading my stories:', error);
        myStoriesData = [];
      }

      // Get current user profile ID for matching
      const currentUserProfileId = currentUser?.id;
      
      // Filter out any stories that might accidentally be yours in the followed stories
      const otherStories = followedUsersStories.filter(story => 
        !(story.studentProfileId === currentUserProfileId ||
          story.studentProfileId === String(currentUserProfileId) ||
          story.studentProfileId === profileId ||
          story.studentProfileId === String(profileId))
      );

      // Group other stories by user and track seen status
      const groupedOtherStories = otherStories.reduce((acc, story) => {
        if (!acc[story.studentProfileId]) {
          acc[story.studentProfileId] = [];
        }
        acc[story.studentProfileId].push(story);
        return acc;
      }, {} as Record<string, typeof otherStories>);

      // Get one representative story per user and enhance with profile info + seen status
      const representativeOtherStories = Object.values(groupedOtherStories).map(userStories => userStories[0]);
      
      const enhancedOtherStories = await Promise.all(
        representativeOtherStories.map(async (story) => {
          try {
            const profileResp = await getStudentProfileById(story.studentProfileId);
            if (profileResp.success && profileResp.data) {
              const profile = profileResp.data.profile;
              const userStories = groupedOtherStories[story.studentProfileId];
              
              // Check if all stories are seen
              const allSeen = userStories.every(s => (s as any).isSeen === true);
              const hasUnseen = userStories.some(s => (s as any).isSeen === false || (s as any).isSeen === undefined);
              
              return {
                ...story,
                authorName: profile.user?.fullname || profile.username || 'Unknown User',
                authorProfilePicture: profile.profilePicture,
                storyCount: userStories.length,
                allStoriesSeen: allSeen,
                hasUnseenStories: hasUnseen,
                userStories: userStories, // Include all stories for this user
              };
            }
          } catch (err) {
            console.error('Failed to fetch profile for story:', story.id);
          }
          const userStories = groupedOtherStories[story.studentProfileId];
          const allSeen = userStories.every(s => (s as any).isSeen === true);
          const hasUnseen = userStories.some(s => (s as any).isSeen === false || (s as any).isSeen === undefined);
          
          return { 
            ...story, 
            authorName: 'Unknown User',
            storyCount: userStories.length,
            allStoriesSeen: allSeen,
            hasUnseenStories: hasUnseen,
            userStories: userStories,
          };
        })
      );

      // Enhance my stories with profile information
      const enhancedMyStories = myStoriesData.map(story => ({
        ...story,
        authorName: currentUser?.user?.fullname || currentUser?.username || 'You',
        authorProfilePicture: currentUser?.profilePicture,
        // For your own stories, we'll track if you've viewed them
        isSeen: false, // Initially not seen
        allStoriesSeen: false, 
        hasUnseenStories: true, // Show colorful ring initially
        isMyOwnStory: true, // Mark as your own story
      }));

      // Story count badges removed - no need for debug logging

      // Use setTimeout to avoid React warning about setState during render
      setTimeout(() => {
        setStories(enhancedOtherStories);
        setMyStories(enhancedMyStories);
        setError(null);
      }, 0);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch stories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchCurrentUser(); 
  }, []);
  
  useEffect(() => { 
    if (currentUser) {
      fetchStories();
    }
  }, [currentUser, profileId]);

  const handleStoryClick = (storyIndex: number) => {
    // storyIndex is the index in the stories array (other users' stories)
    // We need to show ONLY that user's stories
    
    if (storyIndex < 0 || storyIndex >= stories.length) {
      console.error('Invalid story index:', storyIndex);
      return;
    }
    
    const representativeStory = stories[storyIndex];
    
    // Get all stories for this specific user
    const userStories = (representativeStory as any).userStories || [representativeStory];
    
    // Create a filtered array with ONLY this user's stories
    const filteredStoriesForViewer = userStories.map((story: any) => ({
      ...story,
      authorName: representativeStory.authorName,
      authorProfilePicture: representativeStory.authorProfilePicture,
    }));
    
    // Set the filtered view
    setStoriesForViewer(filteredStoriesForViewer);
    setIsFilteredView(true); // Mark that we're in filtered view
    setSelectedStoryIndex(0); // Start from first story of this user
  };
  const handleCloseViewer = () => {
    setSelectedStoryIndex(null);
    setIsFilteredView(false); // Reset filtered view flag when closing
    
    // Mark your own stories as seen when closing the viewer
    if (myStories.length > 0) {
      const updatedMyStories = myStories.map(story => ({
        ...story,
        isSeen: true, // Mark as seen
      }));
      setMyStories(updatedMyStories);
    }
  };
  const handleStoryCreated = () => { setIsUploadingStory(false); fetchStories(); setIsCreateModalOpen(false); };
  const handleStoryUploadStart = () => setIsUploadingStory(true);
  


  // Create stories array for viewer - this will be modified based on context
  const [storiesForViewer, setStoriesForViewer] = useState<StoryWithProfile[]>([]);
  const [isFilteredView, setIsFilteredView] = useState(false); // Track if we're viewing a filtered user's stories

  // Update stories for viewer whenever stories change (only if not in filtered view)
  useEffect(() => {
    // Don't update if we're in a filtered view (viewing a specific user's stories)
    if (isFilteredView) {
      return;
    }

    // Flatten all stories - include all stories from each user, not just representative ones
    const allUserStories = [];
    
    // Add my stories first
    allUserStories.push(...myStories);
    
    // Add all stories from other users (not just representative ones)
    stories.forEach(representativeStory => {
      const userStories = (representativeStory as any).userStories || [representativeStory];
      allUserStories.push(...userStories.map((story: any) => ({
        ...story,
        authorName: representativeStory.authorName,
        authorProfilePicture: representativeStory.authorProfilePicture,
      })));
    });
    
    setStoriesForViewer(allUserStories);
  }, [myStories, stories, isFilteredView]);

const handleMyProfileClick = () => {
  if (myStories.length > 0) {
    // Open ONLY your own stories - don't include other users' stories
    setStoriesForViewer([...myStories]);
    setIsFilteredView(false); // Not a filtered view, just our own stories
    setSelectedStoryIndex(0);
  } else {
    // No stories found - don't show other users' stories as yours
    // This prevents showing someone else's story content with your name
    console.log('No stories found for current user, opening create modal');
    setIsCreateModalOpen(true);
  }
};


  if (loading) return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
      <div className="flex space-x-4 overflow-x-auto">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex-shrink-0">
            <div className="w-16 h-16 bg-gray-300 dark:bg-gray-600 rounded-full animate-pulse" />
            <div className="w-12 h-3 bg-gray-300 dark:bg-gray-600 rounded mt-2 mx-auto animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
        <div className="flex space-x-4 overflow-x-auto pb-2">

          {/* My Profile - Always First */}
          {/* My Profile - Always First */}
<div
  className="flex-shrink-0 cursor-pointer transform hover:scale-105 transition-transform duration-200 group"
  onClick={handleMyProfileClick}  // ← use this
>


  <div className="relative">
    <div className={`w-16 h-16 rounded-full p-0.5 ${
      isUploadingStory
        ? 'bg-gradient-to-r from-blue-500 to-purple-500 animate-spin'
        : myStories.length > 0
          ? (myStories.every(story => (story as any).isSeen) 
              ? 'bg-gray-400 dark:bg-gray-600' // Grey if all your stories are seen
              : 'bg-gradient-to-r from-purple-500 to-cyan-500 shadow-lg shadow-purple-500/30') // Colorful if unseen
          : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
    } transition-all duration-300 group-hover:scale-110`}>
      <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-gray-800 p-0.5">
        {currentUser?.profilePicture ? (
          <img
            src={`${import.meta.env.VITE_API_URL}/${currentUser.profilePicture}`}
            alt="Your Profile"
            className="w-full h-full object-cover rounded-full"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
            <span className="text-white font-bold text-lg">
              {currentUser?.user?.fullname?.[0] || currentUser?.username?.[0] || 'Y'}
            </span>
          </div>
        )}
      </div>
    </div>

    {/* Add Story Plus Icon */}
    {myStories.length === 0 && (
      <div
        className="absolute -bottom-1 -right-1 bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center border-2 border-white dark:border-gray-800 shadow-lg hover:bg-blue-600 transition-colors"
        onClick={(e) => { e.stopPropagation(); setIsCreateModalOpen(true); }}
      >
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
        </svg>
      </div>
    )}

    {/* Active Story Indicator - Only show if stories are unseen */}
    {myStories.length > 0 && !myStories.every(story => (story as any).isSeen) && (
      <div className="absolute top-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800 animate-pulse"></div>
    )}
    
    {/* Don't show story count badge for your own stories (Instagram behavior) */}
  </div>

  <p className="text-xs text-center mt-2 text-gray-600 dark:text-gray-400 max-w-16 truncate font-medium">
    {myStories.length > 0 ? 'Your Story' : 'Add Story'}
  </p>
</div>


          {/* Other Users' Stories */}
          {stories.map((story, index) => (
            <div
              key={`${story.studentProfileId}-${story.id}-${index}`}
              className="flex-shrink-0 cursor-pointer transform hover:scale-105 transition-transform duration-200"
              onClick={() => handleStoryClick(index)} // Pass the index directly
            >
              <div className="relative">
                <div className={`w-16 h-16 rounded-full p-0.5 transition-all duration-300 ${
                  (story as any).allStoriesSeen 
                    ? 'bg-gray-400 dark:bg-gray-600' // All stories seen - grey
                    : (story as any).hasUnseenStories
                      ? 'bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 shadow-lg shadow-pink-500/30' // Has unseen stories - colorful
                      : 'bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500' // Default colorful
                }`}>
                  <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-gray-800 p-0.5">
                    {story.authorProfilePicture ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL}/${story.authorProfilePicture}`}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold">
                          {story.authorName?.[0] || 'U'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Story count badges removed as requested */}
              </div>
              <p className="text-xs text-center mt-2 text-gray-600 dark:text-gray-400 max-w-16 truncate font-medium">
                {story.authorName?.split(' ')[0]}
              </p>
            </div>
          ))}

        </div>
      </div>

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {/* Stories Viewer */}
      {selectedStoryIndex !== null && (
        <StoriesViewer
          stories={storiesForViewer}
          initialStoryIndex={selectedStoryIndex}
          onClose={handleCloseViewer}
          onAddStory={() => setIsCreateModalOpen(true)}
        />
      )}

      {/* Story Creator Modal */}
      <InstagramStoryCreator
        profileId={profileId}
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onStoryCreated={handleStoryCreated}
        onUploadStart={handleStoryUploadStart}
      />
    </>
  );
};
