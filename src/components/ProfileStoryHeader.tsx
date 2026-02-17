import React, { useState, useEffect } from 'react';
import { getMyStudentProfile } from '../api/studentProfileApi';
import { InstagramStoryCreator } from './InstagramStoryCreator';

interface ProfileStoryHeaderProps {
  profileId: string;
  onStoryCreated?: () => void;
  showCreateButton?: boolean;
}

export const ProfileStoryHeader: React.FC<ProfileStoryHeaderProps> = ({ 
  profileId, 
  onStoryCreated,
  showCreateButton = true 
}) => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await getMyStudentProfile();
        if (response.success && response.data) {
          setCurrentUser(response.data.profile);
        }
      } catch (error) {
        console.error('Failed to fetch current user:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  const handleStoryCreated = () => {
    onStoryCreated?.();
    setIsCreateModalOpen(false);
  };

  if (loading) {
    return (
      <div className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md animate-pulse">
        <div className="w-16 h-16 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
        <div className="flex-1">
          <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-32 mb-2"></div>
          <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-24"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md mb-6">
        <div className="flex items-center space-x-4">
          {/* Profile Picture */}
          <div className="relative">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 dark:border-gray-600">
              {currentUser?.profilePicture ? (
                <img 
                  src={`${import.meta.env.VITE_API_URL}/${currentUser.profilePicture}`}
                  alt="Your Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-purple-500 to-cyan-500 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">
                    {currentUser?.user?.fullname?.[0] || currentUser?.username?.[0] || 'Y'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* User Info */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {currentUser?.user?.fullname || currentUser?.username || 'Your Profile'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {currentUser?.bio || 'Share your story with friends'}
            </p>
          </div>
        </div>

        {/* Create Story Button */}
        {showCreateButton && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-full hover:from-pink-600 hover:to-purple-600 transition-all duration-200 transform hover:scale-105"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm font-medium">Add Story</span>
          </button>
        )}
      </div>

      {/* Story Creator Modal */}
      <InstagramStoryCreator
        profileId={profileId}
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onStoryCreated={handleStoryCreated}
      />
    </>
  );
};