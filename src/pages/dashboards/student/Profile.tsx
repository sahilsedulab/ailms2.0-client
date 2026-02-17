import { useEffect, useState, useRef } from 'react';
import { getMyProfile, uploadProfilePhoto } from '../../../api/userApi';
import { getMyStudentProfile, createStudentProfile, updateMyStudentProfile, type StudentProfile } from '../../../api/studentProfileApi';
import { getPostsByAuthor, likePost, unlikePost, deletePost, type Post } from '../../../api/postApi';
import { getFollowStats, type FollowStats } from '../../../api/followApi';
import { achievementApi, type AchievementStats } from '../../../api/achievementApi';
import type { User } from '../../../api/userApi';
import { FloatingParticles } from '../../../components/FloatingParticles';
import CreatePost from '../../../components/CreatePost';
import Comments from '../../../components/Comments';
import PostModal from '../../../components/PostModal';
import FollowersModal from '../../../components/FollowersModal';
import { StoriesViewer } from '../../../components/StoriesViewer';
import { InstagramStoryCreator } from '../../../components/InstagramStoryCreator';
import { storyApi, type Story } from '../../../api/storyApi';
import AlertModal from '../../../components/AlertModal';
import { PersonalInfoCard } from '../../../components/profile/PersonalInfoCard';
import { AcademicDetailsCard } from '../../../components/profile/AcademicDetailsCard';
import { InterestsSkillsCard } from '../../../components/profile/InterestsSkillsCard';
import { ProfilePhotoMenu } from '../../../components/profile/ProfilePhotoMenu';
import StudentAchievements from '../../../components/StudentAchievements';
import { formatNumber } from '@/utils/numberUtils';

// This will be calculated dynamically based on actual data

const StudentProfile = () => {
  const [profile, setProfile] = useState<User | null>(null);
  const [studentProfileData, setStudentProfileData] = useState<StudentProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'posts' | 'achievements' | 'about'>('posts');
  const [achievementStats, setAchievementStats] = useState<AchievementStats | null>(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showComments, setShowComments] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  
  // Follow-related state
  const [followStats, setFollowStats] = useState<FollowStats>({ followers: 0, following: 0, mutualFollowers: 0 });
  const [showConnectionsModal, setShowConnectionsModal] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'followers' | 'following' | 'mutual'>('followers');
  const [followStatsLoading, setFollowStatsLoading] = useState(false);
  
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [showPostMenu, setShowPostMenu] = useState<string | null>(null);
  const [deletingPost, setDeletingPost] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  
  // Story-related state
  interface StoryWithSeen extends Story {
    isSeen?: boolean;
    authorName?: string;
    authorProfilePicture?: string;
  }
  const [myStories, setMyStories] = useState<StoryWithSeen[]>([]);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadingStory, setIsUploadingStory] = useState(false);
  const [showProfilePhotoMenu, setShowProfilePhotoMenu] = useState(false);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);
  
  // Go Social modal state
  const [showGoSocialModal, setShowGoSocialModal] = useState(false);
  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [creatingProfile, setCreatingProfile] = useState(false);
  
  // Bio edit state
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioEditText, setBioEditText] = useState('');
  const [bioSaving, setBioSaving] = useState(false);

  useEffect(() => {
    fetchProfiles();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowPostMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const fetchProfiles = async () => {
    setLoading(true);
    
    // Fetch both user profile and student profile
    const [userResult, studentResult] = await Promise.all([
      getMyProfile(),
      getMyStudentProfile()
    ]);
    
    if (userResult.success && userResult.data) {
      setProfile(userResult.data);
    }
    
    if (studentResult.success && studentResult.data) {
      setStudentProfileData(studentResult.data.profile);
      
      // Fetch posts for this profile
      fetchPosts(studentResult.data.profile.id);
      
      // Fetch follow stats for this profile
      fetchFollowStats(studentResult.data.profile.id);
      
      // Fetch my stories
      fetchMyStories(studentResult.data.profile.id);
    }

    // Fetch achievement stats
    try {
      const achievementResult = await achievementApi.getUserAchievementStats();
      if (achievementResult.success) {
        setAchievementStats(achievementResult.data);
      }
    } catch (error) {
      console.error('Error fetching achievement stats:', error);
    }
    
    setLoading(false);
  };

  const fetchPosts = async (profileId: string) => {
    setPostsLoading(true);
    try {
      const result = await getPostsByAuthor(profileId);
      if (result.success && result.data) {
        // Backend now provides enhanced posts with proper like status and user data
        const enhancedPosts = (result.data.posts || []).map(post => ({
          ...post,
          // Use the new backend fields
          isLiked: post.isLikedByCurrentUser || false,
          authorName: post.author?.user?.fullname || 'Unknown User',
          authorProfilePicture: post.author?.profilePicture || undefined
        }));
        console.log('Enhanced posts for profile:', enhancedPosts.map(p => ({ 
          id: p.id, 
          imageUrls: p.imageUrls,
          videoUrl: p.videoUrl
        })));
        
        // Debug image URLs
        enhancedPosts.forEach(post => {
          if (post.imageUrls && post.imageUrls.length > 0) {
            console.log(`Post ${post.id} image URLs:`, post.imageUrls.map(url => 
              `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${url}`
            ));
          }
        });
        
        setPosts(enhancedPosts);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    }
    setPostsLoading(false);
  };

  const fetchFollowStats = async (profileId: string) => {
    setFollowStatsLoading(true);
    try {
      console.log('Fetching follow stats for profile:', profileId);
      const result = await getFollowStats(profileId);
      console.log('Follow stats result:', result);
      if (result.success && result.data) {
        console.log('Setting follow stats:', result.data.stats);
        setFollowStats(result.data.stats);
      } else {
        console.error('Failed to fetch follow stats:', result.error);
      }
    } catch (error) {
      console.error('Error fetching follow stats:', error);
    }
    setFollowStatsLoading(false);
  };

  const fetchMyStories = async (profileId: string) => {
    try {
      const response = await storyApi.getMyStories(profileId);
      const enhancedStories: StoryWithSeen[] = response.data.map(story => ({
        ...story,
        authorName: profile?.fullname || 'You',
        authorProfilePicture: studentProfileData?.profilePicture,
        isSeen: false, // Initially not seen
      }));
      setMyStories(enhancedStories);
    } catch (error) {
      console.error('Error fetching my stories:', error);
      setMyStories([]);
    }
  };

  const handlePostCreated = () => {
    // Refresh posts after creating a new one
    if (studentProfileData) {
      fetchPosts(studentProfileData.id);
    }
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

  const handleLikeChange = (postId: string, newLikeCount: number, isLiked: boolean) => {
    setPosts(prevPosts => 
      prevPosts.map(post => 
        post.id === postId 
          ? { ...post, likesCount: newLikeCount, isLiked }
          : post
      )
    );
  };

  const handleLikePost = async (post: Post) => {
    // Optimistic update
    const originalIsLiked = post.isLiked || false;
    const originalLikeCount = post.likesCount;
    const newIsLiked = !originalIsLiked;
    const newLikeCount = newIsLiked ? originalLikeCount + 1 : originalLikeCount - 1;
    
    // Update UI immediately
    handleLikeChange(post.id, newLikeCount, newIsLiked);
    
    try {
      const result = originalIsLiked 
        ? await unlikePost(post.id) 
        : await likePost(post.id);
      
      if (!result.success) {
        // Revert optimistic update on failure
        handleLikeChange(post.id, originalLikeCount, originalIsLiked);
        console.error('Failed to update like status:', result.error);
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert optimistic update on error
      handleLikeChange(post.id, originalLikeCount, originalIsLiked);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    setDeletingPost(postId);
    try {
      const result = await deletePost(postId);
      if (result.success) {
        // Remove the post from the local state
        setPosts(prevPosts => prevPosts.filter(post => post.id !== postId));
        setShowPostMenu(null);
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || 'Failed to delete post',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      setAlertModal({
        isOpen: true,
        message: 'An error occurred while deleting the post',
        type: 'error'
      });
    } finally {
      setDeletingPost(null);
    }
  };

  // Story handlers
  const handleProfileClick = () => {
    // Show menu instead of directly opening story viewer
    setShowProfilePhotoMenu(true);
  };

  const handleCloseViewer = () => {
    setSelectedStoryIndex(null);
    // Mark stories as seen when closing
    if (myStories.length > 0) {
      const updatedStories = myStories.map(story => ({ ...story, isSeen: true }));
      setMyStories(updatedStories);
    }
  };

  const handleStoryCreated = () => {
    setIsUploadingStory(false);
    if (studentProfileData) {
      fetchMyStories(studentProfileData.id);
    }
    setIsCreateModalOpen(false);
  };

  const handleStoryUploadStart = () => setIsUploadingStory(true);

  const handleProfilePhotoUpload = async (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setPhotoUploadError('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setPhotoUploadError('File size must be less than 5MB');
      return;
    }

    setUploadingPhoto(true);
    setPhotoUploadError(null);

    try {
      const uploadResult = await uploadProfilePhoto(file);
      
      if (uploadResult.success && uploadResult.data) {
        // The backend automatically updates the student profile with the new photo
        // Just refresh the profile data to get the updated photo
        await fetchProfiles();
        setProfileRefreshKey(prev => prev + 1); // Trigger refresh in child components
      } else {
        setPhotoUploadError(uploadResult.error || 'Failed to upload photo');
      }
    } catch (error) {
      console.error('Photo upload error:', error);
      setPhotoUploadError('An error occurred while uploading the photo');
      } finally {
      setUploadingPhoto(false);
    }
  };

  const handleShareStory = () => {
    setIsCreateModalOpen(true);
  };

  const handleOpenBioEdit = () => {
    setBioEditText(studentProfileData?.bio || '');
    setIsEditingBio(true);
  };

  const handleSaveBio = async () => {
    setBioSaving(true);
    try {
      const result = await updateMyStudentProfile({
        bio: bioEditText.trim()
      });

      if (result.success) {
        setIsEditingBio(false);
        await fetchProfiles();
        setAlertModal({
          isOpen: true,
          message: 'Bio updated successfully!',
          type: 'success'
        });
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || 'Failed to update bio',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error saving bio:', error);
      setAlertModal({
        isOpen: true,
        message: 'An error occurred while saving your bio',
        type: 'error'
      });
    } finally {
      setBioSaving(false);
    }
  };

  const handleCancelBioEdit = () => {
    setIsEditingBio(false);
    setBioEditText('');
  };

  const handleCreateSocialProfile = async () => {
    // Validate username
    if (!username.trim()) {
      setUsernameError('Username is required');
      return;
    }

    // Username validation rules
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    if (!usernameRegex.test(username)) {
      setUsernameError('Username must be 3-20 characters and contain only letters, numbers, and underscores');
      return;
    }

    setCreatingProfile(true);
    setUsernameError('');

    try {
      // Create profile with username
      const result = await createStudentProfile({
        username: username.trim(),
        isProfilePublic: true
      });
      
      if (result.success) {
        // Refresh the profile data
        await fetchProfiles();
        setShowGoSocialModal(false);
        setAlertModal({
          isOpen: true,
          message: `Welcome to the community, @${username}! 🎉`,
          type: 'success'
        });
      } else {
        setUsernameError(result.error || 'Failed to create social profile');
      }
    } catch (error) {
      setUsernameError('An error occurred while creating your profile');
    } finally {
      setCreatingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Profile</h1>
          <p className="text-gray-400 animate-fade-in">Manage your student profile</p>
        </div>
        <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center relative z-10">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Profile</h1>
          <p className="text-gray-400 animate-fade-in">Manage your student profile</p>
        </div>
        <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center relative z-10">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Profile</h1>
          <p className="text-gray-400 animate-fade-in">Manage your student profile</p>
        </div>
        <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center relative z-10">
          <p className="text-red-400">Failed to load profile</p>
        </div>
      </div>
    );
  }

  // Show "Go Social" button if student profile doesn't exist
  if (!studentProfileData) {
    return (
      <div className="relative min-h-screen p-4 md:p-6">
        <FloatingParticles />
        
        <div className="relative z-10 max-w-4xl mx-auto space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Welcome, {profile.fullname}!</h1>
            <p className="text-gray-400 animate-fade-in">Create your social profile to connect with fellow students</p>
          </div>

          {/* Create Social Profile Card */}
          <div className="glass-effect rounded-3xl border border-white/10 p-12 text-center animate-bounce-in shadow-2xl">
            <div className="max-w-2xl mx-auto space-y-8">
              {/* Icon */}
              <div className="relative inline-block">
                <div className="w-32 h-32 bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 rounded-full flex items-center justify-center text-6xl shadow-2xl animate-float-up-down">
                  🚀
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 rounded-full blur-3xl opacity-30 animate-pulse"></div>
              </div>

              {/* Heading */}
              <div className="space-y-4">
                <h2 className="text-3xl md:text-4xl font-bold text-white">
                  Ready to Go Social?
                </h2>
                <p className="text-lg text-gray-300 max-w-xl mx-auto leading-relaxed">
                  Create your social profile to share posts, connect with classmates, participate in challenges, and showcase your achievements!
                </p>
              </div>

              {/* Features Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                {[
                  { icon: '📸', title: 'Share Posts & Stories', desc: 'Share your moments and experiences' },
                  { icon: '👥', title: 'Connect with Students', desc: 'Follow and interact with peers' },
                  { icon: '🎮', title: 'Join Challenges', desc: 'Compete in fun learning challenges' },
                  { icon: '🏆', title: 'Showcase Achievements', desc: 'Display your academic success' }
                ].map((feature, index) => (
                  <div
                    key={index}
                    className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/50 transition-all duration-300 animate-slide-up-fade"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-3xl">{feature.icon}</div>
                      <div>
                        <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
                        <p className="text-gray-400 text-sm">{feature.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Go Social Button */}
              <button
                onClick={() => setShowGoSocialModal(true)}
                className="group relative px-8 py-4 bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-lg font-bold rounded-2xl hover:shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105 flex items-center gap-3 mx-auto overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <span className="relative z-10 flex items-center gap-3">
                  <svg className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Go Social
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </button>

              {/* Info Text */}
              <p className="text-gray-500 text-sm">
                You can customize your profile anytime after creation
              </p>
            </div>
          </div>
        </div>

        <AlertModal
          isOpen={alertModal.isOpen}
          onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
          message={alertModal.message}
          type={alertModal.type}
        />

        {/* Go Social Username Modal */}
        {showGoSocialModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-theme-secondary border border-theme-primary glass-effect-theme rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl animate-bounce">
                  🚀
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Choose Your Username</h3>
                <p className="text-gray-400 text-sm">This will be your unique identity in the community</p>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handleCreateSocialProfile(); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Username *
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">@</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        setUsernameError('');
                      }}
                      placeholder="your_username"
                      className={`w-full pl-10 pr-4 py-3 bg-white/5 border ${
                        usernameError ? 'border-red-500' : 'border-white/10'
                      } rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors`}
                      disabled={creatingProfile}
                      autoFocus
                    />
                  </div>
                  {usernameError && (
                    <p className="text-red-400 text-xs mt-2 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {usernameError}
                    </p>
                  )}
                  <p className="text-gray-500 text-xs mt-2">
                    3-20 characters, letters, numbers, and underscores only
                  </p>
                </div>

                <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-purple-500 text-xs">
                      You can update your bio, profile picture, and other details anytime after creating your profile.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    disabled={creatingProfile || !username.trim()}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {creatingProfile ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Creating...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Create Profile
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowGoSocialModal(false);
                      setUsername('');
                      setUsernameError('');
                    }}
                    disabled={creatingProfile}
                    className="px-6 py-3 bg-white/5 text-white rounded-xl hover:bg-white/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen p-4 md:p-6">
      <FloatingParticles />
      
      {/* Instagram-style Profile Container */}
      <div className="relative z-10 max-w-5xl mx-auto space-y-6">
        
        {/* Profile Header Section */}
        <div className="glass-effect rounded-3xl border border-white/10 overflow-hidden animate-bounce-in shadow-2xl">
          <div className="p-6 md:p-10">
            <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8 lg:gap-12">
              
              {/* Profile Picture with Story Ring */}
              <div className="relative group flex-shrink-0 cursor-pointer" onClick={handleProfileClick}>
                {/* Story Ring */}
                <div className={`w-36 h-36 lg:w-44 lg:h-44 rounded-full p-1 ${
                  isUploadingStory
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 animate-spin'
                    : myStories.length > 0
                      ? (myStories.every(story => story.isSeen) 
                          ? 'bg-gray-400' // Grey if all stories are seen
                          : 'bg-gradient-to-r from-purple-500 to-cyan-500 shadow-lg shadow-purple-500/30') // Colorful if unseen
                      : 'hover:bg-gradient-to-r hover:from-purple-500 hover:to-cyan-500 hover:shadow-lg hover:shadow-purple-500/30'
                } transition-all duration-300 group-hover:scale-105`}>
                  {studentProfileData?.profilePicture ? (
                    <img
                      src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${studentProfileData.profilePicture}`}
                      alt="Profile"
                      className="w-full h-full rounded-full object-cover shadow-2xl group-hover:shadow-purple-500/50 transition-all duration-500 border-4 border-white/30"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-6xl lg:text-7xl font-bold shadow-2xl group-hover:shadow-purple-500/50 transition-all duration-500 border-4 border-white/30">
                      {profile.fullname.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
                
                {/* Add Story Plus Icon */}
                {myStories.length === 0 && (
                  <div
                    className="absolute bottom-2 right-2 bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center border-2 border-white shadow-lg hover:bg-blue-600 transition-colors"
                    onClick={(e) => { e.stopPropagation(); setIsCreateModalOpen(true); }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                )}

                {/* Story Indicator */}
                {myStories.length > 0 && !myStories.every(story => story.isSeen) && (
                  <div className="absolute top-2 right-2 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
                )}
                
                {/* Status Badge */}
                <div className={`absolute -bottom-3 -right-3 w-10 h-10 rounded-full border-4 border-gray-900 flex items-center justify-center shadow-lg ${
                  profile.isActive ? 'bg-green-500' : 'bg-red-500'
                }`}>
                  <div className="w-4 h-4 bg-white rounded-full animate-pulse"></div>
                </div>
                
                {/* Camera Icon for Upload */}
                <label className="absolute bottom-2 right-2 w-10 h-10 bg-gray-800/80 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-gray-700/80 transition-all duration-300 opacity-0 group-hover:opacity-100 cursor-pointer">
                  {uploadingPhoto ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleProfilePhotoUpload(file);
                    }}
                    className="hidden"
                    disabled={uploadingPhoto}
                  />
                </label>

                {/* Upload Error */}
                {photoUploadError && (
                  <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2 bg-red-500/90 text-white text-xs px-3 py-2 rounded-lg whitespace-nowrap">
                    {photoUploadError}
                  </div>
                )}
              </div>

              {/* Profile Info */}
              <div className="flex-1 text-center lg:text-left max-w-2xl">
                {/* Name and Actions */}
                <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6 mb-6">
                  <div>
                    <h1 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">{profile.fullname}</h1>
                    {studentProfileData?.username && (
                      <p className="text-lg text-gray-400 mt-1">@{studentProfileData.username}</p>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex justify-center lg:justify-start gap-8 lg:gap-12 mb-6">
                  <div className="text-center group cursor-pointer">
                    <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">{formatNumber(posts.length)}</div>
                    <div className="text-sm text-gray-400 font-medium">posts</div>
                  </div>
                  <div 
                    className={`text-center group ${studentProfileData ? 'cursor-pointer' : 'cursor-default'}`}
                    onClick={() => {
                      if (studentProfileData) {
                        setModalInitialTab('followers');
                        setShowConnectionsModal(true);
                      }
                    }}
                  >
                    <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                      {followStatsLoading ? '...' : formatNumber(followStats.followers)}
                    </div>
                    <div className="text-sm text-gray-400 font-medium">followers</div>
                  </div>
                  <div 
                    className={`text-center group ${studentProfileData ? 'cursor-pointer' : 'cursor-default'}`}
                    onClick={() => {
                      if (studentProfileData) {
                        setModalInitialTab('following');
                        setShowConnectionsModal(true);
                      }
                    }}
                  >
                    <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                      {followStatsLoading ? '...' : formatNumber(followStats.following)}
                    </div>
                    <div className="text-sm text-gray-400 font-medium">following</div>
                  </div>
                  {/* <div 
                    className={`text-center group ${studentProfileData ? 'cursor-pointer' : 'cursor-default'}`}
                    onClick={() => {
                      if (studentProfileData) {
                        setModalInitialTab('mutual');
                        setShowConnectionsModal(true);
                      }
                    }}
                  >
                    <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                      {followStatsLoading ? '...' : followStats.mutualFollowers}
                    </div>
                    <div className="text-sm text-gray-400 font-medium">mutual</div>
                  </div> */}
                  <div className="text-center group cursor-pointer">
                    <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                      {formatNumber(achievementStats?.totalAchievements) || 0}
                    </div>
                    <div className="text-sm text-gray-400 font-medium">achievements</div>
                  </div>
                </div>

                {/* Bio */}
                <div className="space-y-3 text-sm lg:text-base max-w-lg mx-auto lg:mx-0">
                  {isEditingBio ? (
                    <div className="space-y-2">
                      <textarea
                        value={bioEditText}
                        onChange={(e) => setBioEditText(e.target.value)}
                        placeholder="Tell us about yourself..."
                        rows={4}
                        className="w-full px-4 py-3 bg-white/10 border border-purple-500/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveBio}
                          disabled={bioSaving}
                          className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          {bioSaving ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              Saving...
                            </>
                          ) : (
                            <>
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              Save
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleCancelBioEdit}
                          disabled={bioSaving}
                          className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : studentProfileData?.bio ? (
                    <div 
                      onClick={handleOpenBioEdit}
                      className="text-white font-semibold text-lg leading-relaxed cursor-pointer hover:text-purple-400 transition-colors group p-3 rounded-lg hover:bg-white/5"
                      style={{ 
                        whiteSpace: 'pre-wrap',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word'
                      }}
                      title="Click to edit bio"
                    >
                      {studentProfileData.bio}
                      <span className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity text-sm">✏️</span>
                    </div>
                  ) : (
                    <div 
                      onClick={handleOpenBioEdit}
                      className="text-gray-400 text-lg italic cursor-pointer hover:text-purple-400 transition-colors p-3 rounded-lg hover:bg-white/5"
                      title="Click to add bio"
                    >
                      Add a bio to tell others about yourself...
                    </div>
                  )}
                  <div className="text-gray-300 flex items-center justify-center lg:justify-start gap-2">
                    <span>�</span>
                    <span>
                      {profile.year ? `Year ${profile.year}` : 'Student'}
                      {studentProfileData?.batch && ` • Batch ${studentProfileData.batch}`}
                      {studentProfileData?.section && ` • Section ${studentProfileData.section}`}
                    </span>
                  </div>
                  <div className="text-gray-300 flex items-center justify-center lg:justify-start gap-2">
                    <span>📧</span>
                    <span className="hover:text-purple-400 transition-colors cursor-pointer">{profile.email}</span>
                  </div>
                  <div className="text-gray-300 flex items-center justify-center lg:justify-start gap-2">
                    <span>📱</span>
                    <span className="hover:text-purple-400 transition-colors cursor-pointer">{profile.mobileNumber}</span>
                  </div>
                  {studentProfileData?.enrollmentNumber && (
                    <div className="text-gray-300 flex items-center justify-center lg:justify-start gap-2">
                      <span>🆔</span>
                      <span>Enrollment: {studentProfileData.enrollmentNumber}</span>
                    </div>
                  )}
                  
                  {/* Status Badges */}
                  <div className="flex gap-3 justify-center lg:justify-start mt-4 flex-wrap">
                    <span className={`px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm ${
                      profile.isActive 
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}>
                      {profile.isActive ? '🟢 Active Student' : '🔴 Inactive'}
                    </span>
                    <span className={`px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm ${
                      profile.isApproved 
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                        : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                    }`}>
                      {profile.isApproved ? '✅ Verified Account' : '⏳ Pending Verification'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>



        {/* Navigation Tabs */}
        <div className="glass-effect rounded-2xl border border-white/10 animate-slide-up-fade shadow-lg">
          <div className="flex relative">
            {[
              { id: 'posts', label: 'Posts', icon: '📷', count: formatNumber(posts.length) },
              { id: 'achievements', label: 'Achievements', icon: '🏆', count: formatNumber(achievementStats?.totalAchievements) || 0 },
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
                    {tab.count && (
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
              {/* Posts Header */}
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">My Posts</h2>
                <button 
                  onClick={() => setShowCreatePost(true)}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  New Post
                </button>
              </div>
              
              {/* Create Post Modal */}
              {showCreatePost && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                    <CreatePost 
                      onPostCreated={handlePostCreated}
                      onClose={() => setShowCreatePost(false)}
                    />
                  </div>
                </div>
              )}
              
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
                        
                        {/* Post Actions */}
                        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="relative" ref={menuRef}>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowPostMenu(showPostMenu === post.id ? null : post.id);
                              }}
                              className="w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                              </svg>
                            </button>
                            
                            {/* Dropdown Menu */}
                            {showPostMenu === post.id && (
                              <div className="absolute top-full right-0 mt-2 w-48 bg-gray-900 border border-white/20 rounded-xl shadow-2xl overflow-hidden z-50 animate-bounce-in">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeletePost(post.id);
                                  }}
                                  disabled={deletingPost === post.id}
                                  className="w-full px-4 py-3 text-left text-red-400 hover:bg-red-500/20 transition-colors flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {deletingPost === post.id ? (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-400"></div>
                                  ) : (
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  )}
                                  <span className="text-sm font-medium">
                                    {deletingPost === post.id ? 'Deleting...' : 'Delete Post'}
                                  </span>
                                </button>
                              </div>
                            )}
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
                      <div className="p-4">
                        {post.caption && (
                          <p className="text-gray-300 text-sm line-clamp-2 mb-3">{post.caption}</p>
                        )}
                        
                        {/* Post Stats */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLikePost(post);
                              }}
                              className="flex items-center gap-1 hover:scale-110 transition-transform duration-200"
                            >
                              {post.isLiked ? (
                                <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                                </svg>
                              ) : (
                                <svg className="w-4 h-4 text-gray-400 hover:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                </svg>
                              )}
                              <span className={`text-sm font-medium ${post.isLiked ? 'text-red-500' : 'text-white'}`}>{post.likesCount}</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowComments(post.id);
                              }}
                              className="flex items-center gap-1 hover:scale-110 transition-transform duration-200"
                            >
                              <svg className="w-4 h-4 text-blue-400 hover:text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                              </svg>
                              <span className="text-white text-sm font-medium">{post.commentsCount}</span>
                            </button>
                          </div>
                          <p className="text-gray-500 text-xs">
                            {new Date(post.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Empty State for Posts */
                <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
                  <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
                    📷
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">No Posts Yet</h3>
                  <p className="text-gray-400 mb-6 max-w-md mx-auto">
                    Share your first post to connect with fellow students and showcase your journey!
                  </p>
                  <button 
                    onClick={() => setShowCreatePost(true)}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 flex items-center gap-2 mx-auto"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Your First Post
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'achievements' && (
            <>
              <StudentAchievements />
            </>
          )}

          {activeTab === 'about' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-white text-center mb-6">About Me</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Personal Information Card */}
                <PersonalInfoCard key={`personal-${profileRefreshKey}`} />

                {/* Academic Details Card */}
                <AcademicDetailsCard key={`academic-${profileRefreshKey}`} />
              </div>

              {/* Interests & Skills Card */}
              <InterestsSkillsCard key={`interests-${profileRefreshKey}`} />
            </div>
          )}
        </div>
      </div>

      {/* Profile Photo Menu */}
      <ProfilePhotoMenu
        isOpen={showProfilePhotoMenu}
        onClose={() => setShowProfilePhotoMenu(false)}
        onUpdatePhoto={handleProfilePhotoUpload}
        onShareStory={handleShareStory}
      />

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

      {/* Connections Modal */}
      {showConnectionsModal && studentProfileData && (
        <FollowersModal
          isOpen={showConnectionsModal}
          onClose={() => setShowConnectionsModal(false)}
          profileId={studentProfileData.id}
          initialTab={modalInitialTab}
          followerCount={followStats.followers}
          followingCount={followStats.following}
          mutualCount={followStats.mutualFollowers}
        />
      )}

      {/* Stories Viewer */}
      {selectedStoryIndex !== null && (
        <StoriesViewer
          stories={myStories}
          initialStoryIndex={selectedStoryIndex}
          onClose={handleCloseViewer}
          onAddStory={() => setIsCreateModalOpen(true)}
        />
      )}

      {/* Story Creator Modal */}
      {studentProfileData && (
        <InstagramStoryCreator
          profileId={studentProfileData.id}
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onStoryCreated={handleStoryCreated}
          onUploadStart={handleStoryUploadStart}
        />
      )}

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
};

export default StudentProfile;
