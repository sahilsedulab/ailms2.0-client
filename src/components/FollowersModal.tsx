import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFollowers, getFollowing, getMutualFollowers, type FollowProfile } from '../api/followApi';
import { useTheme } from '../contexts/ThemeContext';

interface FollowersModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
  initialTab?: 'followers' | 'following' | 'mutual';
  followerCount?: number;
  followingCount?: number;
  mutualCount?: number;
}

const FollowersModal = ({ 
  isOpen, 
  onClose, 
  profileId, 
  initialTab = 'followers',
  followerCount = 0,
  followingCount = 0,
  mutualCount = 0
}: FollowersModalProps) => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState<'followers' | 'following' | 'mutual'>(initialTab);
  const [profiles, setProfiles] = useState<FollowProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState({
    followers: followerCount,
    following: followingCount,
    mutual: mutualCount
  });

  useEffect(() => {
    if (isOpen && profileId) {
      fetchProfiles(activeTab);
    }
  }, [isOpen, profileId, activeTab]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const fetchProfiles = async (tab: 'followers' | 'following' | 'mutual') => {
    setLoading(true);
    setError(null);
    
    try {
      let result;
      switch (tab) {
        case 'followers':
          result = await getFollowers(profileId);
          if (result.success && result.data) {
            const data = result.data as { count: number; followers: FollowProfile[] };
            setProfiles(data.followers);
            setCounts(prev => ({ ...prev, followers: data.count }));
          }
          break;
        case 'following':
          result = await getFollowing(profileId);
          if (result.success && result.data) {
            const data = result.data as { count: number; following: FollowProfile[] };
            setProfiles(data.following);
            setCounts(prev => ({ ...prev, following: data.count }));
          }
          break;
        case 'mutual':
          result = await getMutualFollowers(profileId);
          if (result.success && result.data) {
            const data = result.data as { count: number; mutualFollowers: FollowProfile[] };
            setProfiles(data.mutualFollowers);
            setCounts(prev => ({ ...prev, mutual: data.count }));
          }
          break;
      }
      
      if (result && !result.success) {
        setError(result.error || 'Failed to load profiles');
      }
    } catch (err) {
      setError('An error occurred while loading profiles');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: 'followers' | 'following' | 'mutual') => {
    setActiveTab(tab);
    setProfiles([]);
  };

  const handleProfileClick = (profile: FollowProfile) => {
    onClose();
    // Navigate to browse-profiles with the profile ID in state
    navigate('/dashboard/browse-profiles', { 
      state: { selectedProfileId: profile.id }
    });
  };

  if (!isOpen) return null;

  const getEmptyStateMessage = () => {
    switch (activeTab) {
      case 'followers':
        return 'No followers yet';
      case 'following':
        return 'Not following anyone yet';
      case 'mutual':
        return 'No mutual connections yet';
      default:
        return 'No data available';
    }
  };

  const getEmptyStateIcon = () => {
    switch (activeTab) {
      case 'followers':
        return '👥';
      case 'following':
        return '➡️';
      case 'mutual':
        return '🤝';
      default:
        return '📭';
    }
  };

  return (
    <div className={`fixed inset-0 ${isDarkMode ? 'bg-black/50' : 'bg-black/30'} z-50 flex items-center justify-center p-4`}>
      <div className={`${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} rounded-2xl border max-w-md w-full max-h-[85vh] overflow-hidden shadow-2xl`}>
        {/* Header */}
        <div className={`p-4 border-b ${isDarkMode ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Connections</h2>
            <button
              onClick={onClose}
              className={`w-8 h-8 ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-200 hover:bg-gray-300'} rounded-full flex items-center justify-center ${isDarkMode ? 'text-white' : 'text-gray-900'} transition-colors`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Instagram-style Tabs */}
          <div className={`flex border-b ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`}>
            <button
              onClick={() => handleTabChange('followers')}
              className={`flex-1 py-3 text-center text-sm font-medium transition-colors relative ${
                activeTab === 'followers'
                  ? `text-purple-500 border-b-2 border-purple-500`
                  : isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                <span className="font-semibold">{counts.followers}</span>
                <span>Followers</span>
              </div>
            </button>
            <button
              onClick={() => handleTabChange('following')}
              className={`flex-1 py-3 text-center text-sm font-medium transition-colors relative ${
                activeTab === 'following'
                  ? `text-purple-500 border-b-2 border-purple-500`
                  : isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                <span className="font-semibold">{counts.following}</span>
                <span>Following</span>
              </div>
            </button>
            <button
              onClick={() => handleTabChange('mutual')}
              className={`flex-1 py-3 text-center text-sm font-medium transition-colors relative ${
                activeTab === 'mutual'
                  ? `text-purple-500 border-b-2 border-purple-500`
                  : isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                <span className="font-semibold">{counts.mutual}</span>
                <span>Mutual</span>
              </div>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className={`overflow-y-auto max-h-[60vh] scrollbar-thin ${isDarkMode ? 'scrollbar-thumb-purple-500 scrollbar-track-gray-800 hover:scrollbar-thumb-purple-400' : 'scrollbar-thumb-purple-400 scrollbar-track-gray-100 hover:scrollbar-thumb-purple-500'} pr-2 ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}>
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Loading...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <div className={`w-16 h-16 ${isDarkMode ? 'bg-red-500/20' : 'bg-red-100'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                <svg className={`w-8 h-8 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <p className={`mb-4 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>{error}</p>
              <button
                onClick={() => fetchProfiles(activeTab)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : profiles.length === 0 ? (
            <div className="p-8 text-center">
              <div className={`w-16 h-16 ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'} rounded-full flex items-center justify-center mx-auto mb-4 text-2xl`}>
                {getEmptyStateIcon()}
              </div>
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>{getEmptyStateMessage()}</p>
            </div>
          ) : (
            <div className="p-4 space-y-2">
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  className={`flex items-center gap-4 p-3 ${isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'} rounded-xl transition-colors cursor-pointer group`}
                >
                  {/* Profile Picture */}
                  <div 
                    className="flex-shrink-0 cursor-pointer"
                    onClick={() => handleProfileClick(profile)}
                  >
                    {profile.profilePicture ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${profile.profilePicture}`}
                        alt={profile.fullname}
                        className={`w-12 h-12 rounded-full object-cover border-2 ${isDarkMode ? 'border-gray-700 hover:border-purple-500' : 'border-gray-300 hover:border-purple-500'} transition-colors`}
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold">
                        {profile.fullname.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Profile Info */}
                  <div 
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => handleProfileClick(profile)}
                  >
                    <h4 className={`font-medium truncate transition-colors ${isDarkMode ? 'text-white group-hover:text-purple-400' : 'text-gray-900 group-hover:text-purple-600'}`}>
                      {profile.fullname}
                    </h4>
                    {profile.enrollmentNumber && (
                      <p className={`text-sm truncate ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        {profile.enrollmentNumber}
                      </p>
                    )}
                    {activeTab === 'mutual' && (
                      <p className={`text-xs ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>
                        Mutual connection
                      </p>
                    )}
                  </div>

                  {/* Action Button */}
                  <button 
                    onClick={() => handleProfileClick(profile)}
                    className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowersModal;