import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getAllPublicStudentProfiles, getMyStudentProfile, type StudentProfile } from '../../../api/studentProfileApi';
import { getPostsByAuthor, likePost, unlikePost, type Post } from '../../../api/postApi';
import { followProfile, unfollowProfile, checkFollowStatus, getFollowStats, type FollowStats } from '../../../api/followApi';
import { FloatingParticles } from '../../../components/FloatingParticles';
import Comments from '../../../components/Comments';
import PostModal from '../../../components/PostModal';
import FollowersModal from '../../../components/FollowersModal';
import MessageModal from '../../../components/MessageModal';
import ProfileChallengeSection from '../../../components/ProfileChallengeSection';

const BrowseProfiles = () => {
  const location = useLocation();
  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentVisitedUsers, setRecentVisitedUsers] = useState<StudentProfile[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [selectedProfile, setSelectedProfile] = useState<StudentProfile | null>(null);
  const [viewMode, setViewMode] = useState<'browse' | 'profile'>('browse');
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'posts' | 'about' | 'challenges'>('posts');
  const [showComments, setShowComments] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  
  // Follow-related state
  const [followStatus, setFollowStatus] = useState<{ [profileId: string]: boolean }>({});
  const [followLoading, setFollowLoading] = useState<{ [profileId: string]: boolean }>({});
  const [followStats, setFollowStats] = useState<FollowStats>({ followers: 0, following: 0, mutualFollowers: 0 });
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);
  const [showFollowDropdown, setShowFollowDropdown] = useState<{ [profileId: string]: boolean }>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Message modal state
  const [showMessageModal, setShowMessageModal] = useState(false);

  useEffect(() => {
    console.log('BrowseProfiles component mounted');
    fetchProfiles();
  }, []);

  // Handle navigation from followers modal
  useEffect(() => {
    const state = location.state as { selectedProfileId?: string } | null;
    if (state?.selectedProfileId && profiles.length > 0) {
      const profile = profiles.find(p => p.id === state.selectedProfileId);
      if (profile) {
        openProfileView(profile);
      }
    }
  }, [location.state, profiles]);

  // Load recent searches when currentUserId is available
  useEffect(() => {
    if (currentUserId) {
      loadRecentSearches();
    }
  }, [currentUserId]);

  const loadRecentSearches = () => {
    if (!currentUserId) return;
    
    const saved = localStorage.getItem(`recentProfileSearches_${currentUserId}`);
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
    
    const savedUsers = localStorage.getItem(`recentVisitedUsers_${currentUserId}`);
    if (savedUsers) {
      setRecentVisitedUsers(JSON.parse(savedUsers));
    }
  };

  const saveRecentSearch = (term: string) => {
    if (!term.trim() || !currentUserId) return;
    
    const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem(`recentProfileSearches_${currentUserId}`, JSON.stringify(updated));
  };

  const saveRecentVisitedUser = (profile: StudentProfile) => {
    if (!currentUserId) return;
    
    const updated = [profile, ...recentVisitedUsers.filter(u => u.id !== profile.id)].slice(0, 5);
    setRecentVisitedUsers(updated);
    localStorage.setItem(`recentVisitedUsers_${currentUserId}`, JSON.stringify(updated));
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowFollowDropdown({});
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const fetchProfiles = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get current user's profile to exclude it from the list
      const currentUserResult = await getMyStudentProfile();
      let fetchedCurrentUserId: string | null = null;
      
      if (currentUserResult.success && currentUserResult.data) {
        fetchedCurrentUserId = currentUserResult.data.profile.id;
        setCurrentUserId(fetchedCurrentUserId);
      }

      const result = await getAllPublicStudentProfiles();
      if (result.success && result.data) {
        const allProfiles = result.data.profiles || [];
        
        // Filter out current user's profile
        const profilesData = allProfiles.filter(profile => profile.id !== fetchedCurrentUserId);
        setProfiles(profilesData);
        
        // Fetch follow status for all profiles (excluding current user)
        const followStatusPromises = profilesData.map(async (profile) => {
          try {
            const statusResult = await checkFollowStatus(profile.id);
            return {
              profileId: profile.id,
              isFollowing: statusResult.success && statusResult.data ? statusResult.data.isFollowing : false
            };
          } catch (error) {
            console.error(`Error fetching follow status for profile ${profile.id}:`, error);
            return { profileId: profile.id, isFollowing: false };
          }
        });
        
        const followStatusResults = await Promise.all(followStatusPromises);
        const followStatusMap = followStatusResults.reduce((acc, { profileId, isFollowing }) => {
          acc[profileId] = isFollowing;
          return acc;
        }, {} as { [profileId: string]: boolean });
        
        setFollowStatus(followStatusMap);
      } else {
        setError(result.error || 'Failed to load profiles');
      }
    } catch (error) {
      console.error('Error fetching profiles:', error);
      setError('An unexpected error occurred while loading profiles');
    }
    setLoading(false);
  };

  const filteredProfiles = profiles.filter(profile => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      (profile as any).user?.fullname?.toLowerCase().includes(searchLower) ||
      profile.username?.toLowerCase().includes(searchLower) ||
      profile.bio?.toLowerCase().includes(searchLower) ||
      profile.interests?.some(interest => interest.toLowerCase().includes(searchLower)) ||
      profile.skills?.some(skill => skill.toLowerCase().includes(searchLower)) ||
      profile.batch?.toLowerCase().includes(searchLower) ||
      profile.section?.toLowerCase().includes(searchLower) ||
      profile.userId?.toLowerCase().includes(searchLower)
    );
  });

  const openProfileView = (profile: StudentProfile) => {
    setSelectedProfile(profile);
    setViewMode('profile');
    setActiveTab('posts');
    fetchUserPosts(profile.id);
    fetchFollowStatus(profile.id);
    fetchFollowStats(profile.id);
    
    // Save as recent search if there was a search term
    if (searchTerm.trim()) {
      saveRecentSearch(searchTerm.trim());
    }
    
    // Save as recently visited user
    saveRecentVisitedUser(profile);
  };

  const closeProfileView = () => {
    setSelectedProfile(null);
    setViewMode('browse');
    setPosts([]);
    setShowComments(null);
    setSelectedPost(null);
  };

  

  const fetchUserPosts = async (profileId: string) => {
    setPostsLoading(true);
    try {
      const result = await getPostsByAuthor(profileId);
      if (result.success && result.data) {
        const enhancedPosts = (result.data.posts || []).map(post => ({
          ...post,
          isLiked: post.isLikedByCurrentUser || false,
          authorName: post.author?.user?.fullname || 'Unknown User',
          authorProfilePicture: post.author?.profilePicture || undefined
        }));
        setPosts(enhancedPosts);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    }
    setPostsLoading(false);
  };

  const handleLikePost = async (post: Post) => {
    const originalIsLiked = post.isLiked || false;
    const originalLikeCount = post.likesCount;
    const newIsLiked = !originalIsLiked;
    const newLikeCount = newIsLiked ? originalLikeCount + 1 : originalLikeCount - 1;
    
    handleLikeChange(post.id, newLikeCount, newIsLiked);
    
    try {
      const result = originalIsLiked 
        ? await unlikePost(post.id) 
        : await likePost(post.id);
      
      if (!result.success) {
        handleLikeChange(post.id, originalLikeCount, originalIsLiked);
        console.error('Failed to update like status:', result.error);
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      handleLikeChange(post.id, originalLikeCount, originalIsLiked);
    }
  };

  const handleLikeChange = (postId: string, newLikeCount: number, isLiked: boolean) => {
    setPosts(prevPosts => 
      prevPosts.map(post => 
        post.id === postId 
          ? { ...post, likesCount: newLikeCount, isLiked }
          : post
      )
    );
  };

  const handleCommentCountChange = (postId: string, newCount: number) => {
    setPosts(prevPosts => 
      prevPosts.map(post => 
        post.id === postId 
          ? { ...post, commentsCount: newCount }
          : post
      )
    );
    
    // Also update selectedPost if it's the same post
    if (selectedPost && selectedPost.id === postId) {
      setSelectedPost(prev => prev ? { ...prev, commentsCount: newCount } : null);
    }
  };

  const fetchFollowStatus = async (profileId: string) => {
    try {
      const result = await checkFollowStatus(profileId);
      if (result.success && result.data) {
        setFollowStatus(prev => ({
          ...prev,
          [profileId]: result.data!.isFollowing
        }));
      }
    } catch (error) {
      console.error('Error fetching follow status:', error);
    }
  };

  const fetchFollowStats = async (profileId: string) => {
    try {
      console.log('BrowseProfiles: Fetching follow stats for profile:', profileId);
      const result = await getFollowStats(profileId);
      console.log('BrowseProfiles: Follow stats result:', result);
      if (result.success && result.data) {
        console.log('BrowseProfiles: Setting follow stats:', result.data.stats);
        setFollowStats(result.data.stats);
      } else {
        console.error('BrowseProfiles: Failed to fetch follow stats:', result.error);
      }
    } catch (error) {
      console.error('BrowseProfiles: Error fetching follow stats:', error);
    }
  };

  const handleFollowToggle = async (profileId: string) => {
    const isCurrentlyFollowing = followStatus[profileId] || false;
    
    // Set loading state
    setFollowLoading(prev => ({ ...prev, [profileId]: true }));
    
    // Optimistic update
    setFollowStatus(prev => ({
      ...prev,
      [profileId]: !isCurrentlyFollowing
    }));
    
    // Update stats optimistically
    setFollowStats(prev => ({
      ...prev,
      followers: isCurrentlyFollowing ? prev.followers - 1 : prev.followers + 1
    }));

    try {
      const result = isCurrentlyFollowing 
        ? await unfollowProfile(profileId)
        : await followProfile(profileId);
      
      if (!result.success) {
        // Revert optimistic updates on failure
        setFollowStatus(prev => ({
          ...prev,
          [profileId]: isCurrentlyFollowing
        }));
        setFollowStats(prev => ({
          ...prev,
          followers: isCurrentlyFollowing ? prev.followers + 1 : prev.followers - 1
        }));
        console.error('Failed to update follow status:', result.error);
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      // Revert optimistic updates on error
      setFollowStatus(prev => ({
        ...prev,
        [profileId]: isCurrentlyFollowing
      }));
      setFollowStats(prev => ({
        ...prev,
        followers: isCurrentlyFollowing ? prev.followers + 1 : prev.followers - 1
      }));
    } finally {
      setFollowLoading(prev => ({ ...prev, [profileId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Browse Profiles</h1>
          <p className="text-gray-400 animate-fade-in">Discover and connect with fellow students</p>
        </div>
        <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center relative z-10">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profiles...</p>
        </div>
      </div>
    );
  }

  // Instagram-style Profile View
  if (viewMode === 'profile' && selectedProfile) {
    return (
      <div className="relative min-h-screen p-4 md:p-6">
        <FloatingParticles />
        
        {/* Instagram-style Profile Container */}
        <div className="relative z-10 max-w-5xl mx-auto space-y-6">
          
          {/* Back Button */}
          <button
            onClick={closeProfileView}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Browse
          </button>
          
          {/* Profile Header Section */}
          <div className="glass-effect rounded-3xl border border-white/10 overflow-hidden animate-bounce-in shadow-2xl">
            <div className="p-6 md:p-10">
              <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8 lg:gap-12">
                
                {/* Profile Picture */}
                <div className="relative group flex-shrink-0">
                  {selectedProfile.profilePicture ? (
                    <img
                      src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${selectedProfile.profilePicture}`}
                      alt="Profile"
                      className="w-36 h-36 lg:w-44 lg:h-44 rounded-full object-cover shadow-2xl group-hover:shadow-purple-500/50 transition-all duration-500 border-4 border-white/30 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-36 h-36 lg:w-44 lg:h-44 bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-6xl lg:text-7xl font-bold shadow-2xl group-hover:shadow-purple-500/50 transition-all duration-500 border-4 border-white/30 group-hover:scale-105">
                      {(selectedProfile as any).user?.fullname ? (selectedProfile as any).user.fullname.charAt(0).toUpperCase() : 
                       selectedProfile.userId ? selectedProfile.userId.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
                </div>

                {/* Profile Info */}
                <div className="flex-1 text-center lg:text-left max-w-2xl">
                  {/* Name and Actions */}
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6 mb-6">
                    <div>
                      <h1 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">
                        {(selectedProfile as any).user?.fullname || `Student ${selectedProfile.userId?.slice(-4) || 'Unknown'}`}
                      </h1>
                      {selectedProfile?.username && (
                        <p className="text-lg text-gray-400 mt-1">@{selectedProfile.username}</p>
                      )}
                    </div>
                    <div className="flex gap-3 justify-center lg:justify-start">
                      {followStatus[selectedProfile.id] ? (
                        <div className="relative" ref={dropdownRef}>
                          <button 
                            onClick={() => setShowFollowDropdown(prev => ({ 
                              ...prev, 
                              [selectedProfile.id]: !prev[selectedProfile.id] 
                            }))}
                            disabled={followLoading[selectedProfile.id]}
                            className="px-8 py-2.5 bg-gray-600 text-white rounded-xl hover:bg-gray-700 hover:shadow-xl hover:scale-105 transition-all duration-300 font-semibold text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {followLoading[selectedProfile.id] && (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            )}
                            Following
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          
                          {showFollowDropdown[selectedProfile.id] && (
                            <div className="absolute top-full left-0 mt-2 w-48 bg-gray-800 border border-white/10 rounded-xl shadow-2xl z-50">
                              <button
                                onClick={() => {
                                  handleFollowToggle(selectedProfile.id);
                                  setShowFollowDropdown(prev => ({ ...prev, [selectedProfile.id]: false }));
                                }}
                                className="w-full px-4 py-3 text-left text-red-400 hover:bg-red-500/10 rounded-xl transition-colors flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                Unfollow
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <button 
                          onClick={() => handleFollowToggle(selectedProfile.id)}
                          disabled={followLoading[selectedProfile.id]}
                          className="px-8 py-2.5 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-300 font-semibold text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {followLoading[selectedProfile.id] && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          )}
                          Follow
                        </button>
                      )}
                      <button 
                        onClick={() => setShowMessageModal(true)}
                        className="px-4 py-2.5 bg-white/10 backdrop-blur-sm text-white rounded-xl hover:bg-white/20 transition-all duration-300 hover:scale-105"
                        title="Send Message"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex justify-center lg:justify-start gap-8 lg:gap-12 mb-6">
                    <div className="text-center group cursor-pointer">
                      <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">{posts.length}</div>
                      <div className="text-sm text-gray-400 font-medium">posts</div>
                    </div>
                    <div 
                      className="text-center group cursor-pointer"
                      onClick={() => setShowFollowersModal(true)}
                    >
                      <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                        {followStats.followers}
                      </div>
                      <div className="text-sm text-gray-400 font-medium">followers</div>
                    </div>
                    <div 
                      className="text-center group cursor-pointer"
                      onClick={() => setShowFollowingModal(true)}
                    >
                      <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                        {followStats.following}
                      </div>
                      <div className="text-sm text-gray-400 font-medium">following</div>
                    </div>
                  </div>

                  {/* Bio */}
                  <div className="space-y-3 text-sm lg:text-base max-w-lg mx-auto lg:mx-0">
                    {selectedProfile.bio ? (
                      <div 
                        className="text-white font-semibold text-lg leading-relaxed"
                        style={{ 
                          whiteSpace: 'pre-wrap',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word'
                        }}
                      >
                        {selectedProfile.bio}
                      </div>
                    ) : (
                      <div className="text-gray-400 text-lg italic">No bio available</div>
                    )}
                    <div className="text-gray-300 flex items-center justify-center lg:justify-start gap-2">
                      <span>🎓</span>
                      <span>
                        Student
                        {selectedProfile.batch && ` • Batch ${selectedProfile.batch}`}
                        {selectedProfile.section && ` • Section ${selectedProfile.section}`}
                      </span>
                    </div>
                    {selectedProfile.enrollmentNumber && (
                      <div className="text-gray-300 flex items-center justify-center lg:justify-start gap-2">
                        <span>🆔</span>
                        <span>Enrollment: {selectedProfile.enrollmentNumber}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="glass-effect rounded-2xl border border-white/10 animate-slide-up-fade shadow-lg">
            <div className="flex relative">
              {[
                { id: 'posts', label: 'Posts', icon: '📷', count: posts.length },
                { id: 'challenges', label: 'Challenges', icon: '⚔️', count: null },
                { id: 'about', label: 'About', icon: '👤', count: null }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 px-6 py-5 text-center transition-all duration-300 relative group ${
                    activeTab === tab.id
                      ? 'text-white bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border-b-2 border-purple-500'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{tab.icon}</span>
                      <span className="font-medium">{tab.label}</span>
                      {tab.count !== null && (
                        <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                          {tab.count}
                        </span>
                      )}
                    </div>
                  </div>
                  {activeTab === tab.id && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-cyan-500"></div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Content Area */}
          <div className="animate-fade-in">
            {activeTab === 'posts' && (
              <div className="space-y-6">
                {/* Posts Content */}
                {postsLoading ? (
                  <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading posts...</p>
                  </div>
                ) : posts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {posts.map((post, index) => (
                      <div
                        key={post.id}
                        className="glass-effect rounded-2xl border border-white/10 overflow-hidden hover:border-purple-500/50 transition-all duration-300 hover:scale-105 animate-bounce-in group cursor-pointer shadow-lg"
                        style={{ animationDelay: `${index * 0.1}s` }}
                        onClick={() => setSelectedPost(post)}
                      >
                        <div className="relative aspect-square">
                          {(post.imageUrls && post.imageUrls.length > 0) || post.videoUrl || post.youtubeVideoId ? (
                            post.youtubeVideoId ? (
                              <div className="w-full h-full relative">
                                <img
                                  src={`https://img.youtube.com/vi/${post.youtubeVideoId}/maxresdefault.jpg`}
                                  alt="YouTube thumbnail"
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${post.youtubeVideoId}/hqdefault.jpg`;
                                  }}
                                />
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                                    <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M8 5v14l11-7z" />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            ) : post.videoUrl ? (
                              <video
                                src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${post.videoUrl}`}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                muted
                              />
                            ) : (
                              <img
                                src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${post.imageUrls?.[0]}`}
                                alt="Post media"
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            )
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-cyan-500/20 flex items-center justify-center">
                              <div className="text-center p-4">
                                <div className="text-4xl mb-2">📝</div>
                                <p className="text-white text-sm line-clamp-3">{post.caption}</p>
                              </div>
                            </div>
                          )}
                          
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <div className="flex gap-6 text-white">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLikePost(post);
                                }}
                                className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-3 py-2 rounded-full hover:bg-black/50 transition-colors"
                              >
                                {post.isLiked ? (
                                  <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                                  </svg>
                                ) : (
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                  </svg>
                                )}
                                <span className={`font-semibold ${post.isLiked ? 'text-red-500' : 'text-white'}`}>{post.likesCount}</span>
                              </button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowComments(post.id);
                                }}
                                className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-3 py-2 rounded-full hover:bg-black/50 transition-colors"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <span className="font-semibold">{post.commentsCount}</span>
                              </button>
                            </div>
                          </div>
                          
                          {/* Multiple Media Indicator */}
                          {post.imageUrls && post.imageUrls.length > 1 && (
                            <div className="absolute top-3 left-3 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full text-white text-xs">
                              1/{post.imageUrls.length}
                            </div>
                          )}
                        </div>
                        
                        {/* Post Content Preview */}
                        {post.caption && (
                          <div className="p-4">
                            <p className="text-gray-300 text-sm line-clamp-2">{post.caption}</p>
                            <p className="text-gray-500 text-xs mt-2">
                              {new Date(post.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
                    <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
                      📷
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-4">No Posts Yet</h3>
                    <p className="text-gray-400 mb-6 max-w-md mx-auto">
                      This user hasn't shared any posts yet.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'challenges' && selectedProfile && (
              <div className="animate-fade-in">
                <ProfileChallengeSection
                  userId={selectedProfile.id}
                  userName={selectedProfile.username || (selectedProfile as any).user?.fullname || 'Student'}
                  canChallenge={followStatus[selectedProfile.id] === true && selectedProfile.id !== currentUserId}
                  isOwnProfile={selectedProfile.id === currentUserId}
                />
              </div>
            )}

            {activeTab === 'about' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-white text-center">About</h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Profile Information Card */}
                  <div className="glass-effect rounded-2xl border border-white/10 p-6 animate-bounce-in shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <h3 className="text-xl font-bold text-white">Profile Information</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                        <div className="text-sm text-gray-400 mb-1">Full Name</div>
                        <div className="text-white font-medium">
                          {(selectedProfile as any).user?.fullname || 'Not provided'}
                        </div>
                      </div>
                      {selectedProfile.username && (
                        <div className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                          <div className="text-sm text-gray-400 mb-1">Username</div>
                          <div className="text-white font-medium">@{selectedProfile.username}</div>
                        </div>
                      )}
                      <div className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                        <div className="text-sm text-gray-400 mb-1">Batch</div>
                        <div className="text-white font-medium">{selectedProfile.batch || 'Not specified'}</div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                        <div className="text-sm text-gray-400 mb-1">Section</div>
                        <div className="text-white font-medium">{selectedProfile.section || 'Not specified'}</div>
                      </div>
                      {selectedProfile.enrollmentNumber && (
                        <div className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                          <div className="text-sm text-gray-400 mb-1">Enrollment Number</div>
                          <div className="text-white font-medium">{selectedProfile.enrollmentNumber}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Skills & Interests Card */}
                  <div className="glass-effect rounded-2xl border border-white/10 p-6 animate-bounce-in shadow-lg" style={{ animationDelay: '0.1s' }}>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                      </div>
                      <h3 className="text-xl font-bold text-white">Skills & Interests</h3>
                    </div>
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-purple-400 font-semibold mb-3">Technical Skills</h4>
                        <div className="flex flex-wrap gap-2">
                          {(selectedProfile.skills && selectedProfile.skills.length > 0) ? 
                            selectedProfile.skills.map((skill) => (
                              <span key={skill} className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
                                {skill}
                              </span>
                            )) : 
                            <div className="text-gray-400 italic text-sm">
                              No skills listed
                            </div>
                          }
                        </div>
                      </div>
                      <div>
                        <h4 className="text-cyan-400 font-semibold mb-3">Interests</h4>
                        <div className="flex flex-wrap gap-2">
                          {(selectedProfile.interests && selectedProfile.interests.length > 0) ? 
                            selectedProfile.interests.map((interest) => (
                              <span key={interest} className="px-3 py-1 bg-cyan-500/20 text-cyan-300 rounded-full text-sm">
                                {interest}
                              </span>
                            )) : 
                            <div className="text-gray-400 italic text-sm">
                              No interests listed
                            </div>
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bio Section */}
                {selectedProfile.bio && (
                  <div className="glass-effect rounded-2xl border border-white/10 p-6 animate-bounce-in shadow-lg" style={{ animationDelay: '0.2s' }}>
                    <h3 className="text-xl font-bold text-white mb-4">Bio</h3>
                    <p 
                      className="text-gray-300 leading-relaxed"
                      style={{ 
                        whiteSpace: 'pre-wrap',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word'
                      }}
                    >
                      {selectedProfile.bio}
                    </p>
                  </div>
                )}

                {/* Social Links */}
                {selectedProfile.socialLinks && Object.values(selectedProfile.socialLinks).some(link => link) && (
                  <div className="glass-effect rounded-2xl border border-white/10 p-6 animate-bounce-in shadow-lg" style={{ animationDelay: '0.3s' }}>
                    <h3 className="text-xl font-bold text-white mb-4">Social Links</h3>
                    <div className="space-y-3">
                      {Object.entries(selectedProfile.socialLinks).map(([platform, url]) => {
                        if (!url) return null;
                        return (
                          <a
                            key={platform}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                          >
                            <span className="capitalize text-gray-400 font-medium">{platform}:</span>
                            <span className="text-purple-400 hover:text-purple-300 flex-1 truncate">{url}</span>
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Comments Modal */}
        {showComments && (
          <Comments
            postId={showComments}
            isOpen={!!showComments}
            onClose={() => setShowComments(null)}
            onCommentCountChange={(count) => handleCommentCountChange(showComments, count)}
          />
        )}

        {/* Post Modal */}
        {selectedPost && (
          <PostModal
            post={selectedPost}
            isOpen={!!selectedPost}
            onClose={() => setSelectedPost(null)}
            onLikeChange={handleLikeChange}
            onCommentCountChange={handleCommentCountChange}
            onPostDelete={(postId) => {
              setPosts(prevPosts => prevPosts.filter(post => post.id !== postId));
              setSelectedPost(null);
            }}
          />
        )}

        {/* Followers Modal */}
        {showFollowersModal && selectedProfile && (
          <FollowersModal
            isOpen={showFollowersModal}
            onClose={() => setShowFollowersModal(false)}
            profileId={selectedProfile.id}
            initialTab="followers"
            followerCount={followStats.followers}
            followingCount={followStats.following}
            mutualCount={followStats.mutualFollowers}
          />
        )}

        {/* Following Modal */}
        {showFollowingModal && selectedProfile && (
          <FollowersModal
            isOpen={showFollowingModal}
            onClose={() => setShowFollowingModal(false)}
            profileId={selectedProfile.id}
            initialTab="following"
            followerCount={followStats.followers}
            followingCount={followStats.following}
            mutualCount={followStats.mutualFollowers}
          />
        )}

        {/* Message Modal */}
        {showMessageModal && selectedProfile && (
          <MessageModal
            isOpen={showMessageModal}
            onClose={() => setShowMessageModal(false)}
            receiverId={selectedProfile.userId}
            receiverName={(selectedProfile as any).user?.fullname || `Student ${selectedProfile.userId?.slice(-4) || 'Unknown'}`}
            receiverProfilePicture={selectedProfile.profilePicture}
          />
        )}
      </div>
    );
  }

  // Browse Profiles View
  return (
    <div className="relative min-h-screen p-4 md:p-6">
      <FloatingParticles />
      
      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold gradient-text animate-fade-in">Browse Profiles</h1>
          <p className="text-gray-400 animate-fade-in">
            Discover and connect with fellow students from your university
          </p>
        </div>

        <div className="space-y-6">
          {/* Back Button */}
          <button
            onClick={closeProfileView}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Post
          </button>
        </div>

        {/* Search Bar */}
        <div className="glass-effect rounded-2xl border border-white/10 p-6">
          <div className="relative max-w-2xl mx-auto">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchTerm.trim()) {
                  saveRecentSearch(searchTerm.trim());
                }
              }}
              placeholder="Search by name, interests, skills, batch..."
              className="w-full px-6 py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 pl-12"
            />
            <svg 
              className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>

          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="glass-effect rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center animate-fade-in">
            <p className="text-red-400 font-medium">{error}</p>
            <button 
              onClick={fetchProfiles}
              className="mt-2 px-4 py-2 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Profile List - Only show when searching */}
        {searchTerm.trim() && filteredProfiles.length > 0 ? (
          <div className="glass-effect rounded-2xl border border-white/10 p-6">
            <div className="space-y-4">
              {filteredProfiles.map((profile, index) => (
                <div
                  key={profile.id}
                  className="flex items-center gap-4 p-4 hover:bg-white/5 rounded-xl transition-all duration-300 cursor-pointer group"
                  style={{ animationDelay: `${index * 0.05}s` }}
                  onClick={() => openProfileView(profile)}
                >
                  {/* Profile Picture */}
                  <div className="flex-shrink-0">
                    {profile.profilePicture ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${profile.profilePicture}`}
                        alt="Profile"
                        className="w-14 h-14 rounded-full object-cover border-2 border-white/20 group-hover:border-purple-500/50 transition-colors"
                      />
                    ) : (
                      <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-lg font-bold border-2 border-white/20 group-hover:border-purple-500/50 transition-colors">
                        {(profile as any).user?.fullname ? (profile as any).user.fullname.charAt(0).toUpperCase() : 
                         profile.userId ? profile.userId.charAt(0).toUpperCase() : '?'}
                      </div>
                    )}
                  </div>

                  {/* Profile Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-white font-semibold text-base group-hover:text-purple-400 transition-colors truncate">
                        {(profile as any).user?.fullname || `Student ${profile.userId?.slice(-4) || 'Unknown'}`}
                      </h3>
                      {profile.username && (
                        <p className="text-gray-400 text-sm">@{profile.username}</p>
                      )}
                      {profile.batch && (
                        <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded-full text-xs flex-shrink-0">
                          {profile.batch}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 text-sm truncate">
                      {profile.bio || 
                       (profile.skills && profile.skills.length > 0 ? profile.skills.slice(0, 2).join(', ') : 'Student Profile')}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex-shrink-0 flex items-center gap-2">
                    {/* Message Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProfile(profile);
                        setShowMessageModal(true);
                      }}
                      className="w-10 h-10 bg-white/10 hover:bg-cyan-500/20 rounded-full flex items-center justify-center transition-all duration-300 opacity-0 group-hover:opacity-100 hover:scale-110"
                      title="Send Message"
                    >
                      <svg className="w-4 h-4 text-gray-400 hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </button>

                    {/* Follow/Connect Button */}
                    {followStatus[profile.id] ? (
                      <div className="relative">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowFollowDropdown(prev => ({ 
                              ...prev, 
                              [profile.id]: !prev[profile.id] 
                            }));
                          }}
                          disabled={followLoading[profile.id]}
                          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 hover:shadow-lg transition-all duration-300 text-sm font-medium opacity-0 group-hover:opacity-100 flex items-center gap-2 disabled:opacity-50"
                        >
                          {followLoading[profile.id] && (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                          )}
                          Following
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        
                        {showFollowDropdown[profile.id] && (
                          <div className="absolute top-full right-0 mt-2 w-40 bg-gray-800 border border-white/10 rounded-xl shadow-2xl z-50">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFollowToggle(profile.id);
                                setShowFollowDropdown(prev => ({ ...prev, [profile.id]: false }));
                              }}
                              className="w-full px-3 py-2 text-left text-red-400 hover:bg-red-500/10 rounded-xl transition-colors flex items-center gap-2 text-sm"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                              Unfollow
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFollowToggle(profile.id);
                        }}
                        disabled={followLoading[profile.id]}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-lg hover:shadow-lg transition-all duration-300 text-sm font-medium opacity-0 group-hover:opacity-100 flex items-center gap-2 disabled:opacity-50"
                      >
                        {followLoading[profile.id] && (
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                        )}
                        Follow
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : searchTerm.trim() ? (
          <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
            <div className="w-24 h-24 bg-gradient-to-r from-gray-500 to-gray-600 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl">
              🔍
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Profiles Found</h3>
            <p className="text-gray-400 mb-4">
              No profiles match your search for "{searchTerm}"
            </p>
            <button
              onClick={() => setSearchTerm('')}
              className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Recent Visited Users */}
            {recentVisitedUsers.length > 0 && (
              <div className="glass-effect rounded-2xl border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    Recently Visited Users
                  </h3>
                  <button
                    onClick={() => {
                      setRecentVisitedUsers([]);
                      if (currentUserId) {
                        localStorage.removeItem(`recentVisitedUsers_${currentUserId}`);
                      }
                    }}
                    className="text-gray-400 hover:text-red-400 transition-colors text-sm"
                  >
                    Clear all
                  </button>
                </div>
                <div className="space-y-3">
                  {recentVisitedUsers.map((profile, index) => (
                    <div
                      key={profile.id}
                      className="flex items-center gap-4 p-4 hover:bg-white/5 rounded-xl transition-all duration-300 cursor-pointer group animate-fade-in"
                      style={{ animationDelay: `${index * 0.1}s` }}
                      onClick={() => openProfileView(profile)}
                    >
                      {/* Profile Picture */}
                      <div className="flex-shrink-0">
                        {profile.profilePicture ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${profile.profilePicture}`}
                            alt={(profile as any).user?.fullname || 'Profile'}
                            className="w-14 h-14 rounded-full object-cover border-2 border-white/20 group-hover:border-purple-500/50 transition-colors"
                          />
                        ) : (
                          <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-lg font-bold border-2 border-white/20 group-hover:border-purple-500/50 transition-colors">
                            {(profile as any).user?.fullname ? (profile as any).user.fullname.charAt(0).toUpperCase() : 
                             profile.userId ? profile.userId.charAt(0).toUpperCase() : '?'}
                          </div>
                        )}
                      </div>

                      {/* Profile Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-white font-semibold text-base group-hover:text-purple-400 transition-colors truncate">
                            {(profile as any).user?.fullname || `Student ${profile.userId?.slice(-4) || 'Unknown'}`}
                          </h4>
                          {profile.username && (
                            <p className="text-gray-400 text-sm">@{profile.username}</p>
                          )}
                          {profile.batch && (
                            <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded-full text-xs flex-shrink-0">
                              {profile.batch}
                            </span>
                          )}
                        </div>
                        <p className="text-gray-400 text-sm truncate">
                          {profile.bio || 
                           (profile.skills && profile.skills.length > 0 ? profile.skills.slice(0, 2).join(', ') : 'Student Profile')}
                        </p>
                      </div>

                      {/* Visit Indicator */}
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                          <svg className="w-4 h-4 text-gray-400 group-hover:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div className="glass-effect rounded-2xl border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    Recent Searches
                  </h3>
                  <button
                    onClick={() => {
                      setRecentSearches([]);
                      if (currentUserId) {
                        localStorage.removeItem(`recentProfileSearches_${currentUserId}`);
                      }
                    }}
                    className="text-gray-400 hover:text-red-400 transition-colors text-sm"
                  >
                    Clear all
                  </button>
                </div>
                <div className="flex flex-wrap gap-3">
                  {recentSearches.map((search, index) => (
                    <button
                      key={index}
                      onClick={() => setSearchTerm(search)}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-cyan-500/50 rounded-xl text-white transition-all duration-300 flex items-center gap-2 group animate-fade-in"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <svg className="w-4 h-4 text-gray-400 group-hover:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <span className="group-hover:text-cyan-400 transition-colors">{search}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Default Welcome State */}
            {recentVisitedUsers.length === 0 && recentSearches.length === 0 && (
              <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
                <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl animate-bounce">
                  👥
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Discover Students</h3>
                <p className="text-gray-400 mb-6 max-w-md mx-auto">
                  Use the search bar above to find and connect with fellow students. Search by name, interests, skills, or batch.
                </p>
                <div className="flex flex-wrap justify-center gap-2 mb-6">
                  <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">Search by name</span>
                  <span className="px-3 py-1 bg-cyan-500/20 text-cyan-300 rounded-full text-sm">Find by skills</span>
                  <span className="px-3 py-1 bg-pink-500/20 text-pink-300 rounded-full text-sm">Browse by batch</span>
                </div>
                <div className="text-gray-500 text-sm">
                  Start exploring to see your recent searches and visited users here
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowseProfiles;
