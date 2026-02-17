import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllPosts, likePost, unlikePost, type Post } from '../../../api/postApi';
import { getMyStudentProfile } from '../../../api/studentProfileApi';
import { FloatingParticles } from '../../../components/FloatingParticles';

import PostModal from '../../../components/PostModal';

const Posts = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPost, setSelectedPost] = useState<Post | null>(null);


  const navigate = useNavigate();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get current user's profile to exclude their posts from the feed
      const currentUserResult = await getMyStudentProfile();
      let currentUserId: string | null = null;
      
      if (currentUserResult.success && currentUserResult.data) {
        currentUserId = currentUserResult.data.profile.id;
      }

      const result = await getAllPosts();
      console.log('Posts API result:', result);
      if (result.success && result.data) {
        const allPosts = result.data.posts || [];
        console.log('All posts from server:', allPosts.length);
        console.log('Raw posts data from backend:', allPosts);
        
        // Filter out current user's posts from the feed
        const otherUsersPosts = allPosts.filter(post => post.authorId !== currentUserId);
        console.log('Filtered posts (excluding current user):', otherUsersPosts.length);
        
        // Backend now provides enhanced posts with proper like status and user data
        const enhancedPosts = otherUsersPosts.map(post => ({
          ...post,
          // Use the new backend fields
          isLiked: post.isLikedByCurrentUser || false,
          authorName: post.author?.user?.fullname || 'Unknown User',
          authorProfilePicture: post.author?.profilePicture || undefined
        }));
        
        console.log('Enhanced posts from server:', enhancedPosts.map(p => ({ 
          id: p.id, 
          authorName: p.authorName, 
          isLiked: p.isLiked,
          isLikedByCurrentUser: p.isLikedByCurrentUser,
          likesCount: p.likesCount,
          imageUrls: p.imageUrls,
          videoUrl: p.videoUrl
        })));
        
        // Debug image URLs for Posts feed
        enhancedPosts.forEach(post => {
          if (post.imageUrls && post.imageUrls.length > 0) {
            console.log(`Posts feed - Post ${post.id} image URLs:`, post.imageUrls.map(url => 
              `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${url}`
            ));
          }
        });
        
        setPosts(enhancedPosts);
      } else {
        setError(result.error || 'Failed to load posts');
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
      setError('An unexpected error occurred while loading posts');
    }
    setLoading(false);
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

  const handleLikePost = async (post: Post) => {
    console.log('Posts handleLikePost - Post state:', {
      id: post.id,
      isLiked: post.isLiked,
      likesCount: post.likesCount
    });
    
    // Optimistic update
    const originalIsLiked = post.isLiked || false;
    const originalLikeCount = post.likesCount;
    const newIsLiked = !originalIsLiked;
    const newLikeCount = newIsLiked ? originalLikeCount + 1 : originalLikeCount - 1;
    
    console.log('Posts handleLikePost - Action:', originalIsLiked ? 'UNLIKE' : 'LIKE');
    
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



  const handleSearchFocus = () => {
    console.log('Search bar clicked/focused - navigating to browse profiles');
    // Navigate to browse profiles page immediately when search bar is clicked (Instagram behavior)
    navigate('/dashboard/browse-profiles', { replace: true });
  };



  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Posts Feed</h1>
          <p className="text-gray-400 animate-fade-in">Discover what your fellow students are sharing</p>
        </div>
        <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center relative z-10">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading posts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Page Header */}
      <div className="relative z-10">
        <div className="mb-6">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Posts Feed</h1>
          <p className="text-gray-400 animate-fade-in">Discover what your fellow students are sharing</p>
        </div>

        {/* Instagram-style Search Bar */}
        <div className="relative max-w-2xl mx-auto mb-8 instagram-search">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value=""
              onFocus={handleSearchFocus}
              onClick={handleSearchFocus}
              placeholder="Search profiles..."
              className="w-full pl-10 pr-12 py-4 bg-white/5  border border-white/10 rounded-2xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all duration-300 text-lg cursor-pointer"
              readOnly
            />

          </div>


        </div>
      </div>



      {/* Error Message */}
      {error && (
        <div className="glass-effect rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center animate-fade-in relative z-10">
          <p className="text-red-400 font-medium">{error}</p>
          <button 
            onClick={fetchPosts}
            className="mt-2 px-4 py-2 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Equal Grid Layout */}
      {posts.length > 0 ? (
        <div className="relative z-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {posts.map((post, index) => (
              <div
                key={post.id}
                className="relative aspect-square bg-black cursor-pointer group overflow-hidden rounded-2xl animate-fadeIn glass-effect border border-white/10 hover:border-purple-500/50 transition-all duration-300 hover:scale-105 shadow-lg"
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => setSelectedPost(post)}
              >
                {/* Media */}
                {post.youtubeVideoId ? (
                  <div className="w-full h-full relative">
                    <img
                      src={`https://img.youtube.com/vi/${post.youtubeVideoId}/maxresdefault.jpg`}
                      alt="YouTube thumbnail"
                      className="w-full h-full object-cover rounded-2xl group-hover:scale-110 transition-transform duration-500"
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
                    className="w-full h-full object-cover rounded-2xl group-hover:scale-110 transition-transform duration-500"
                    muted
                    loop
                  />
                ) : post.imageUrls && post.imageUrls.length > 0 ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${post.imageUrls[0]}`}
                    alt="Post"
                    className="w-full h-full object-cover rounded-2xl group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-cyan-500/20 flex items-center justify-center rounded-2xl">
                    <div className="text-center p-4">
                      <div className="text-4xl mb-2">📝</div>
                      <p className="text-white text-sm line-clamp-3">{post.caption}</p>
                    </div>
                  </div>
                )}

                {/* Hover Overlay with Stats */}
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
                    <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-3 py-2 rounded-full">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span className="font-semibold">{post.commentsCount}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Info Bar */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {post.authorProfilePicture ? (
                        <img
                          src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${post.authorProfilePicture}`}
                          alt="Author"
                          className="w-6 h-6 rounded-full object-cover border border-white/20"
                        />
                      ) : (
                        <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-xs">
                          {post.authorName ? post.authorName.charAt(0).toUpperCase() : 
                           post.author?.user?.fullname ? post.author.user.fullname.charAt(0).toUpperCase() :
                           post.author?.userId ? post.author.userId.charAt(0).toUpperCase() : 'U'}
                        </div>
                      )}
                      <span className="text-white font-medium text-sm">
                        {post.authorName || 
                         post.author?.user?.fullname || 
                         post.author?.userId || 
                         `Student ${post.authorId.slice(-4)}`}
                      </span>
                    </div>
                    
                    {/* Multiple Media Indicator */}
                    {post.imageUrls && post.imageUrls.length > 1 && (
                      <div className="bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full text-white text-xs">
                        1/{post.imageUrls.length}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="relative z-10 text-center py-12">
          <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
            📱
          </div>
          <h3 className="text-2xl font-bold text-white mb-4">No Posts to Show</h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            No posts to show at the moment. Check back later for updates from your fellow students!
          </p>
        </div>
      )}

      {/* Full Post Modal */}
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
    </div>
  );
};

export default Posts;