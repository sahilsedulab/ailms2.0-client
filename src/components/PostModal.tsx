import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { likePost, unlikePost, deletePost, type Post } from '../api/postApi';
import { 
  getCommentsByPost, 
  createComment, 
  deleteComment,
  createReply,
  getRepliesByComment,
  likeComment,
  unlikeComment,
  likeReply,
  unlikeReply,
  type Comment, 
  type Reply,
  type CreateCommentData 
} from '../api/commentApi';
import { getMyProfile, type User } from '../api/userApi';
import AlertModal from './AlertModal';

interface PostModalProps {
  post: Post;
  isOpen: boolean;
  onClose: () => void;
  onLikeChange?: (postId: string, newLikeCount: number, isLiked: boolean) => void;
  onCommentCountChange?: (postId: string, newCount: number) => void;
  onPostDelete?: (postId: string) => void;
}

const PostModal = ({ post, isOpen, onClose, onLikeChange, onCommentCountChange, onPostDelete }: PostModalProps) => {
  const [currentPost, setCurrentPost] = useState(post);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });

  // Update currentPost when post prop changes
  useEffect(() => {
    setCurrentPost(post);
    console.log('PostModal - Post prop updated:', {
      id: post.id,
      isLiked: post.isLiked,
      likesCount: post.likesCount
    });
  }, [post]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [newReply, setNewReply] = useState('');
  const [replies, setReplies] = useState<{ [commentId: string]: Reply[] }>({});
  const [showReplies, setShowReplies] = useState<{ [commentId: string]: boolean }>({});
  const [loadingReplies, setLoadingReplies] = useState<{ [commentId: string]: boolean }>({});
  const [showPostMenu, setShowPostMenu] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [likeLoading, setLikeLoading] = useState<Record<string, boolean>>({});
  const [replyLikeLoading, setReplyLikeLoading] = useState<Record<string, boolean>>({});
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchComments();
      fetchCurrentUser();
    }
  }, [isOpen, currentPost.id]);

  const fetchCurrentUser = async () => {
    try {
      const result = await getMyProfile();
      if (result.success && result.data) {
        setCurrentUser(result.data);
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  const handleDeletePost = async () => {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    setDeletingPost(true);
    try {
      const result = await deletePost(currentPost.id);
      if (result.success) {
        onPostDelete?.(currentPost.id);
        onClose();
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
      setDeletingPost(false);
    }
  };

  const fetchComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getCommentsByPost(currentPost.id);
      if (result.success && result.data) {
        setComments(result.data.comments || []);
      } else {
        setError(result.error || 'Failed to load comments');
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
      setError('An unexpected error occurred while loading comments');
    }
    setLoading(false);
  };

  const fetchReplies = async (commentId: string) => {
    setLoadingReplies(prev => ({ ...prev, [commentId]: true }));
    try {
      const result = await getRepliesByComment(commentId);
      if (result.success && result.data) {
        setReplies(prev => ({ ...prev, [commentId]: result.data!.replies || [] }));
        setShowReplies(prev => ({ ...prev, [commentId]: true }));
      }
    } catch (error) {
      console.error('Error fetching replies:', error);
    }
    setLoadingReplies(prev => ({ ...prev, [commentId]: false }));
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const commentData: CreateCommentData = { content: newComment.trim() };
      const result = await createComment(currentPost.id, commentData);
      
      if (result.success && result.data) {
        // Create a properly formatted comment with current user info
        const newCommentWithUser = {
          ...result.data.comment,
          user: currentUser ? {
            id: currentUser.id,
            userId: currentUser.id,
            fullname: currentUser.fullname,
            email: currentUser.email,
            profilePicture: undefined // Will be handled by student profile
          } : undefined
        };
        
        setComments(prev => [newCommentWithUser, ...prev]);
        setNewComment('');
        
        const newCommentCount = currentPost.commentsCount + 1;
        setCurrentPost(prev => ({
          ...prev,
          commentsCount: newCommentCount
        }));
        
        // Update parent component
        onCommentCountChange?.(currentPost.id, newCommentCount);
        
        setError(null);
      } else {
        setError(result.error || 'Failed to post comment');
      }
    } catch (error) {
      console.error('Error creating comment:', error);
      setError('An unexpected error occurred while posting comment');
    }
    setSubmitting(false);
  };

  const handleSubmitReply = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!newReply.trim()) return;

    setSubmitting(true);
    try {
      const replyData: CreateCommentData = { content: newReply.trim() };
      const result = await createReply(commentId, replyData);
      
      if (result.success && result.data) {
        // Create a properly formatted reply with current user info
        const newReplyWithUser = {
          ...result.data.reply,
          user: currentUser ? {
            id: currentUser.id,
            userId: currentUser.id,
            fullname: currentUser.fullname,
            email: currentUser.email,
            profilePicture: undefined // Will be handled by student profile
          } : undefined
        };
        
        setReplies(prev => ({
          ...prev,
          [commentId]: [newReplyWithUser, ...(prev[commentId] || [])]
        }));
        setNewReply('');
        setReplyingTo(null);
        
        // Update comment replies count
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, repliesCount: (comment.repliesCount || 0) + 1 }
            : comment
        ));
      }
    } catch (error) {
      console.error('Error creating reply:', error);
    }
    setSubmitting(false);
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const result = await deleteComment(commentId);
      if (result.success) {
        setComments(prev => prev.filter(c => c.id !== commentId));
        
        const newCommentCount = currentPost.commentsCount - 1;
        setCurrentPost(prev => ({
          ...prev,
          commentsCount: newCommentCount
        }));
        
        // Update parent component
        onCommentCountChange?.(currentPost.id, newCommentCount);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  const handleToggleCommentLike = async (comment: Comment) => {
    if (likeLoading[comment.id]) return;

    setLikeLoading(prev => ({ ...prev, [comment.id]: true }));

    const isLiked = comment.isLikedByCurrentUser || false;
    const currentLikes = comment.likesCount || 0;

    // Optimistic update
    setComments(prev =>
      prev.map(c =>
        c.id === comment.id
          ? {
            ...c,
            isLikedByCurrentUser: !isLiked,
            likesCount: currentLikes + (isLiked ? -1 : 1),
          }
          : c
      )
    );

    try {
      const result = isLiked 
        ? await unlikeComment(comment.id)
        : await likeComment(comment.id);
        
      if (!result.success) {
        throw new Error(result.error || 'Failed to toggle like');
      }
    } catch (error) {
      console.error('Error toggling comment like:', error);
      
      // Rollback optimistic update
      setComments(prev =>
        prev.map(c =>
          c.id === comment.id
            ? {
              ...c,
              isLikedByCurrentUser: isLiked,
              likesCount: currentLikes,
            }
            : c
        )
      );
      
      setError(`Failed to ${isLiked ? 'unlike' : 'like'} comment. Please try again.`);
      setTimeout(() => setError(null), 3000);
    } finally {
      setLikeLoading(prev => ({ ...prev, [comment.id]: false }));
    }
  };

  const handleToggleReplyLike = async (commentId: string, reply: Reply) => {
    if (replyLikeLoading[reply.id]) return;

    setReplyLikeLoading(prev => ({ ...prev, [reply.id]: true }));

    const isLiked = reply.isLikedByCurrentUser || false;
    const currentLikes = reply.likesCount || 0;

    // Optimistic UI update
    setReplies(prev => ({
      ...prev,
      [commentId]: prev[commentId]?.map(r =>
        r.id === reply.id
          ? {
            ...r,
            isLikedByCurrentUser: !isLiked,
            likesCount: currentLikes + (isLiked ? -1 : 1),
          }
          : r
      ) || [],
    }));

    try {
      const result = isLiked 
        ? await unlikeReply(reply.id)
        : await likeReply(reply.id);
        
      if (!result.success) {
        throw new Error(result.error || 'Failed to toggle like');
      }
    } catch (error: any) {
      console.error('Error toggling reply like:', error);

      // Rollback on failure
      setReplies(prev => ({
        ...prev,
        [commentId]: prev[commentId]?.map(r =>
          r.id === reply.id
            ? {
              ...r,
              isLikedByCurrentUser: isLiked,
              likesCount: currentLikes,
            }
            : r
        ) || [],
      }));
      
      setError(`Failed to ${isLiked ? 'unlike' : 'like'} reply. Please try again.`);
      setTimeout(() => setError(null), 3000);
    } finally {
      setReplyLikeLoading(prev => ({ ...prev, [reply.id]: false }));
    }
  };

  const handleLike = async () => {
    // Prevent multiple clicks while processing
    if (submitting) return;
    
    console.log('PostModal handleLike - Current post state:', {
      id: currentPost.id,
      isLiked: currentPost.isLiked,
      likesCount: currentPost.likesCount
    });
    
    // Optimistic update
    const originalIsLiked = currentPost.isLiked || false;
    const originalLikeCount = currentPost.likesCount;
    const newIsLiked = !originalIsLiked;
    const newLikeCount = newIsLiked ? originalLikeCount + 1 : originalLikeCount - 1;
    
    console.log('PostModal handleLike - Action:', originalIsLiked ? 'UNLIKE' : 'LIKE');
    
    // Update UI immediately
    setCurrentPost(prev => ({
      ...prev,
      isLiked: newIsLiked,
      likesCount: newLikeCount
    }));
    
    onLikeChange?.(currentPost.id, newLikeCount, newIsLiked);
    
    try {
      const result = originalIsLiked 
        ? await unlikePost(currentPost.id) 
        : await likePost(currentPost.id);
      
      if (!result.success) {
        // Revert optimistic update on failure
        setCurrentPost(prev => ({
          ...prev,
          isLiked: originalIsLiked,
          likesCount: originalLikeCount
        }));
        
        onLikeChange?.(currentPost.id, originalLikeCount, originalIsLiked);
        
        // Show error message
        setError(result.error || 'Failed to update like status');
        setTimeout(() => setError(null), 3000);
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      
      // Revert optimistic update on error
      setCurrentPost(prev => ({
        ...prev,
        isLiked: originalIsLiked,
        likesCount: originalLikeCount
      }));
      
      onLikeChange?.(currentPost.id, originalLikeCount, originalIsLiked);
      
      setError('Network error. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowPostMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      {/* Background Overlay */}
      {/* <div 
        className="absolute inset-0 bg-black bg-opacity-80"
        onClick={onClose}
      /> */}

      {/* Modal Container */}
      <div className="fixed inset-0   bg-transparent flex items-center justify-center p-4 z-50">

  <div className="bg-white rounded-lg shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden animate-fadeIn relative">
        {/* Action Buttons */}
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          {/* Delete Button - Only show if current user owns the post */}
          {currentUser && currentPost.authorId === currentUser.id && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setShowPostMenu(!showPostMenu)}
                className="w-10 h-10 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full flex items-center justify-center text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </button>
              
              {/* Dropdown Menu */}
              {showPostMenu && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-gray-900 border border-white/20 rounded-xl shadow-2xl overflow-hidden z-50">
                  <button
                    onClick={handleDeletePost}
                    disabled={deletingPost}
                    className="w-full px-4 py-3 text-left text-red-400 hover:bg-red-500/20 transition-colors flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deletingPost ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-400"></div>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    )}
                    <span className="text-sm font-medium">
                      {deletingPost ? 'Deleting...' : 'Delete Post'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
          
          {/* Close Button */}
          <button
            onClick={onClose}
            className="w-10 h-10 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full flex items-center justify-center text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex h-full max-h-[80vh]">
          {/* Image Section */}
          <div className="flex-1 bg-black flex items-center justify-center min-h-96 overflow-hidden">
            {currentPost.youtubeVideoId ? (
              <div className="w-full h-full relative youtube-no-branding" style={{ 
                overflow: 'hidden',
                backgroundColor: '#000'
              }}>
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://www.youtube-nocookie.com/embed/${currentPost.youtubeVideoId}?modestbranding=1&rel=0&showinfo=0&fs=0&controls=1&iv_load_policy=3&disablekb=1`}
                  title="YouTube video player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    display: 'block'
                  }}
                />
              </div>
            ) : currentPost.videoUrl ? (
              <video
                src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${currentPost.videoUrl}`}
                controls
                className="max-w-full max-h-full object-contain"
              />
            ) : currentPost.imageUrls && currentPost.imageUrls.length > 0 ? (
              <img
                src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${currentPost.imageUrls[0]}`}
                alt="Post media"
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <div className="w-full h-96 bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
                <div className="text-center p-8">
                  <div className="text-6xl mb-4">📝</div>
                  <p className="text-white text-xl leading-relaxed">{currentPost.caption}</p>
                </div>
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="w-96 bg-white flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                {currentPost.authorProfilePicture ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${currentPost.authorProfilePicture}`}
                    alt="Author"
                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold">
                    {currentPost.authorName ? currentPost.authorName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div>
                  <h3 className="text-gray-900 font-semibold">
                    {currentPost.authorName || 'Unknown User'}
                  </h3>
                  <p className="text-gray-500 text-sm">
                    {new Date(currentPost.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {/* Caption */}
              {currentPost.caption && (
                <div className="p-4 border-b border-gray-200">
                  <div className="flex gap-3">
                    {currentPost.authorProfilePicture ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${currentPost.authorProfilePicture}`}
                        alt="Author"
                        className="w-8 h-8 rounded-full object-cover border border-gray-200 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {currentPost.authorName ? currentPost.authorName.charAt(0).toUpperCase() : 'U'}
                      </div>
                    )}
                    <div>
                      <span className="text-gray-900 font-semibold text-sm mr-2">
                        {currentPost.authorName || 'Unknown User'}
                      </span>
                      <span className="text-gray-700 text-sm">{currentPost.caption}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Comments */}
              <div className="p-4">
                {error && (
                  <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}
                
                <div className="space-y-4">
                  {/* Comment Input */}
                  <form onSubmit={handleSubmitComment}>
                    <div className="flex gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {currentUser ? currentUser.fullname.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="flex-1">
                        <textarea
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Add a comment..."
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
                        />
                        <div className="flex justify-end mt-2">
                          <button 
                            type="submit"
                            disabled={submitting || !newComment.trim()}
                            className="px-4 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                          >
                            {submitting && (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                            )}
                            {submitting ? 'Posting...' : 'Post'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>

                  {/* Comments List */}
                  {loading ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500 mx-auto mb-2"></div>
                      <p className="text-gray-500 text-sm">Loading comments...</p>
                    </div>
                  ) : comments.length > 0 ? (
                    <div className="space-y-4">
                      {comments.map((comment) => (
                        <div key={comment.id} className="space-y-3">
                          {/* Main Comment */}
                          <div className="flex gap-3">
                            {comment.user?.profilePicture ? (
                              <img
                                src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${comment.user.profilePicture}`}
                                alt="Commenter"
                                className="w-8 h-8 rounded-full object-cover border border-gray-200 flex-shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                                {comment.user?.fullname ? comment.user.fullname.charAt(0).toUpperCase() : 'U'}
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-900 font-semibold text-sm">
                                    {comment.user?.fullname || 'Unknown User'}
                                  </span>
                                  <span className="text-gray-500 text-xs">
                                    {new Date(comment.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                <button
                                  onClick={() => handleDeleteComment(comment.id)}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                              <p className="text-gray-700 text-sm mb-2">{comment.content}</p>
                              
                              {/* Comment Actions */}
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <button
                                  onClick={() => handleToggleCommentLike(comment)}
                                  disabled={likeLoading[comment.id]}
                                  className={`flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                    comment.isLikedByCurrentUser
                                      ? 'text-red-500'
                                      : 'hover:text-red-500'
                                  }`}
                                >
                                  {likeLoading[comment.id] ? (
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                                  ) : (
                                    <svg className="w-3 h-3" fill={comment.isLikedByCurrentUser ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                    </svg>
                                  )}
                                  {comment.likesCount || 0}
                                </button>
                                <button
                                  onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                                  className="hover:text-purple-600 transition-colors"
                                >
                                  Reply
                                </button>
                                {(comment.repliesCount || 0) > 0 && (
                                  <button
                                    onClick={() => {
                                      if (showReplies[comment.id]) {
                                        setShowReplies(prev => ({ ...prev, [comment.id]: false }));
                                      } else {
                                        fetchReplies(comment.id);
                                      }
                                    }}
                                    className="hover:text-purple-600 transition-colors flex items-center gap-1"
                                  >
                                    {loadingReplies[comment.id] ? (
                                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-500"></div>
                                    ) : (
                                      <>
                                        {showReplies[comment.id] ? 'Hide' : 'View'} {comment.repliesCount} {comment.repliesCount === 1 ? 'reply' : 'replies'}
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>

                              {/* Reply Input */}
                              {replyingTo === comment.id && (
                                <form onSubmit={(e) => handleSubmitReply(e, comment.id)} className="mt-3">
                                  <div className="flex gap-2">
                                    <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                      {currentUser ? currentUser.fullname.charAt(0).toUpperCase() : 'U'}
                                    </div>
                                    <div className="flex-1">
                                      <textarea
                                        value={newReply}
                                        onChange={(e) => setNewReply(e.target.value)}
                                        placeholder="Write a reply..."
                                        rows={2}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none text-xs"
                                      />
                                      <div className="flex justify-end gap-2 mt-1">
                                        <button 
                                          type="button"
                                          onClick={() => {
                                            setReplyingTo(null);
                                            setNewReply('');
                                          }}
                                          className="px-2 py-1 text-gray-500 hover:text-gray-700 transition-colors text-xs"
                                        >
                                          Cancel
                                        </button>
                                        <button 
                                          type="submit"
                                          disabled={submitting || !newReply.trim()}
                                          className="px-3 py-1 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                          Reply
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </form>
                              )}

                              {/* Replies */}
                              {showReplies[comment.id] && replies[comment.id] && (
                                <div className="mt-3 ml-4 space-y-2 border-l-2 border-gray-100 pl-3">
                                  {replies[comment.id].map((reply) => (
                                    <div key={reply.id} className="flex gap-2">
                                      {reply.user?.profilePicture ? (
                                        <img
                                          src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${reply.user.profilePicture}`}
                                          alt="Replier"
                                          className="w-6 h-6 rounded-full object-cover border border-gray-200 flex-shrink-0"
                                        />
                                      ) : (
                                        <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                          {reply.user?.fullname ? reply.user.fullname.charAt(0).toUpperCase() : 'U'}
                                        </div>
                                      )}
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className="text-gray-900 font-semibold text-xs">
                                            {reply.user?.fullname || 'Unknown User'}
                                          </span>
                                          <span className="text-gray-500 text-xs">
                                            {new Date(reply.createdAt).toLocaleDateString()}
                                          </span>
                                        </div>
                                        <p className="text-gray-700 text-xs">{reply.content}</p>
                                        
                                        {/* Reply Actions */}
                                        <div className="mt-1 flex items-center gap-3 text-xs">
                                          <button
                                            onClick={() => handleToggleReplyLike(comment.id, reply)}
                                            disabled={replyLikeLoading[reply.id]}
                                            className={`flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                              reply.isLikedByCurrentUser
                                                ? 'text-red-500'
                                                : 'text-gray-400 hover:text-red-500'
                                            }`}
                                          >
                                            {replyLikeLoading[reply.id] ? (
                                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                                            ) : (
                                              <svg className="w-3 h-3" fill={reply.isLikedByCurrentUser ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                              </svg>
                                            )}
                                            {reply.likesCount || 0}
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
                        💬
                      </div>
                      <h4 className="text-gray-900 font-medium mb-1">No comments yet</h4>
                      <p className="text-gray-500 text-sm">Be the first to comment on this post!</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleLike}
                    className={`transition-colors ${
                      currentPost.isLiked 
                        ? 'text-red-500' 
                        : 'text-gray-700 hover:text-gray-900'
                    }`}
                  >
                    <svg 
                      className="w-6 h-6" 
                      fill={currentPost.isLiked ? "currentColor" : "none"} 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" 
                      />
                    </svg>
                  </button>
                  
                  <button className="text-gray-700 hover:text-gray-900 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </button>

                  <button className="text-gray-700 hover:text-gray-900 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                    </svg>
                  </button>
                </div>
                
                <button className="text-gray-700 hover:text-gray-900 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                </button>
              </div>

              {/* Likes Count */}
              {currentPost.likesCount > 0 && (
                <p className="text-gray-900 font-semibold text-sm mb-2">
                  {currentPost.likesCount} {currentPost.likesCount === 1 ? 'like' : 'likes'}
                </p>
              )}

              {/* Multiple Images Indicator */}
              {currentPost.imageUrls && currentPost.imageUrls.length > 1 && (
                <div className="flex items-center gap-2 text-gray-500">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm">1 / {currentPost.imageUrls.length}</span>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      </div>

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
     </div>,
    document.body
  );
};

export default PostModal;