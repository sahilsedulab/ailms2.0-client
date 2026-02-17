import { useState, useEffect } from 'react';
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

interface CommentsProps {
  postId: string;
  isOpen: boolean;
  onClose: () => void;
  onCommentCountChange?: (count: number) => void;
}

const Comments = ({ postId, isOpen, onClose, onCommentCountChange }: CommentsProps) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replies, setReplies] = useState<{ [commentId: string]: Reply[] }>({});
  const [showReplies, setShowReplies] = useState<{ [commentId: string]: boolean }>({});
  const [loadingReplies, setLoadingReplies] = useState<{ [commentId: string]: boolean }>({});
  const [error, setError] = useState<string | null>(null);
  const [likeLoading, setLikeLoading] = useState<Record<string, boolean>>({});
  const [replyLikeLoading, setReplyLikeLoading] = useState<Record<string, boolean>>({});



  useEffect(() => {
    if (isOpen) {
      fetchComments();
    }
  }, [isOpen, postId]);

  const fetchComments = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('Fetching comments for post:', postId);
      const result = await getCommentsByPost(postId);
      console.log('Comments API result:', result);
      
      if (result.success && result.data) {
        const comments = result.data.comments || [];
        console.log('Comments received:', comments);
        
        // Log each comment's like data for debugging
        comments.forEach((comment, index) => {
          console.log(`Comment ${index + 1}:`, {
            id: comment.id,
            likesCount: comment.likesCount,
            isLikedByCurrentUser: comment.isLikedByCurrentUser,
            content: comment.content.substring(0, 50) + '...'
          });
        });
        
        setComments(comments);
        onCommentCountChange?.(result.data.count || 0);
      } else {
        console.error('Failed to fetch comments:', result.error);
        setError(result.error || 'Failed to load comments');
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
      setError('An unexpected error occurred while loading comments');
    }
    setLoading(false);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const commentData: CreateCommentData = { content: newComment.trim() };
      const result = await createComment(postId, commentData);

      if (result.success && result.data) {
        setComments(prev => [result.data!.comment, ...prev]);
        setNewComment('');
        onCommentCountChange?.(comments.length + 1);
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

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const result = await deleteComment(commentId);
      if (result.success) {
        setComments(prev => prev.filter(c => c.id !== commentId));
        onCommentCountChange?.(comments.length - 1);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  const handleSubmitReply = async (commentId: string) => {
    if (!replyText.trim()) return;

    setSubmitting(true);
    try {
      const replyData: CreateCommentData = { content: replyText.trim() };
      const result = await createReply(commentId, replyData);

      if (result.success && result.data) {
        setReplies(prev => ({
          ...prev,
          [commentId]: [result.data!.reply, ...(prev[commentId] || [])]
        }));
        setReplyText('');
        setReplyingTo(null);

        // Update comment replies count
        setComments(prev => prev.map(comment =>
          comment.id === commentId
            ? { ...comment, repliesCount: (comment.repliesCount || 0) + 1 }
            : comment
        ));

        setError(null);
      } else {
        setError(result.error || 'Failed to post reply');
      }
    } catch (error) {
      console.error('Error creating reply:', error);
      setError('An unexpected error occurred while posting reply');
    }
    setSubmitting(false);
  };

  const fetchReplies = async (commentId: string) => {
    setLoadingReplies(prev => ({ ...prev, [commentId]: true }));
    try {
      const result = await getRepliesByComment(commentId);
      if (result.success && result.data) {
        setReplies(prev => ({
          ...prev,
          [commentId]: result.data!.replies || []
        }));
        setShowReplies(prev => ({ ...prev, [commentId]: true }));
      }
    } catch (error) {
      console.error('Error fetching replies:', error);
    }
    setLoadingReplies(prev => ({ ...prev, [commentId]: false }));
  };

  const toggleReplies = (commentId: string) => {
    const isShowing = showReplies[commentId];

    if (isShowing) {
      setShowReplies(prev => ({ ...prev, [commentId]: false }));
    } else {
      fetchReplies(commentId);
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
      console.log(`${isLiked ? 'Unliking' : 'Liking'} comment:`, comment.id);
      
      const result = isLiked 
        ? await unlikeComment(comment.id)
        : await likeComment(comment.id);
        
      console.log('Like/unlike result:', result);
        
      if (!result.success) {
        throw new Error(result.error || 'Failed to toggle like');
      }
      
      console.log('Comment like toggled successfully');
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
      console.log(`${isLiked ? 'Unliking' : 'Liking'} reply:`, reply.id);
      
      const result = isLiked 
        ? await unlikeReply(reply.id)
        : await likeReply(reply.id);
        
      console.log('Reply like/unlike result:', result);
        
      if (!result.success) {
        throw new Error(result.error || 'Failed to toggle like');
      }
      
      console.log('Reply like toggled successfully');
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
      
      if (error.message?.includes('postId') || error.message?.includes('default value')) {
        setError('Database configuration issue. Please contact support.');
      } else {
        setError(`Failed to ${isLiked ? 'unlike' : 'like'} reply. Please try again.`);
      }
    } finally {
      setReplyLikeLoading(prev => ({ ...prev, [reply.id]: false }));
    }
  };



  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-effect rounded-2xl border border-white/10 max-w-2xl w-full max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Comments</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Comment Form */}
        <div className="p-6 border-b border-white/10">
          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmitComment} className="space-y-4">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              rows={3}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {submitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                {submitting ? 'Posting...' : 'Post Comment'}
              </button>
            </div>
          </form>
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto max-h-96">
          {loading ? (
            <div className="p-6 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-gray-400">Loading comments...</p>
            </div>
          ) : comments.length > 0 ? (
            <div className="p-6 space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="space-y-3">
                  {/* Comment */}
                  <div className="flex gap-3">
                    {comment.user?.profilePicture ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${comment.user.profilePicture}`}
                        alt="Commenter"
                        className="w-8 h-8 rounded-full object-cover border border-white/20 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {comment.user?.fullname ? comment.user.fullname.charAt(0).toUpperCase() : 'U'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="bg-white/5 rounded-xl p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-white font-medium text-sm">
                            {comment.user?.fullname || 'Anonymous'}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400 text-xs">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              className="text-gray-400 hover:text-red-400 transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        <p className="text-gray-300 text-sm">{comment.content}</p>
                      </div>

                      {/* Comment Actions */}
                      <div className="flex items-center gap-4 mt-2 text-xs">
                        {/* Like button */}
                        <button
                          onClick={() => handleToggleCommentLike(comment)}
                          disabled={likeLoading[comment.id]}
                          className={`flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${comment.isLikedByCurrentUser
                            ? 'text-red-400'
                            : 'text-gray-400 hover:text-red-400'
                            }`}
                        >
                          {likeLoading[comment.id] ? (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-400"></div>
                          ) : (
                            '❤️'
                          )} {comment.likesCount || 0}
                        </button>

                        <button
                          onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                          className="text-gray-400 hover:text-purple-400 transition-colors"
                        >
                          Reply
                        </button>

                        {(comment.repliesCount || 0) > 0 && (
                          <button
                            onClick={() => toggleReplies(comment.id)}
                            className="text-gray-400 hover:text-purple-400 transition-colors flex items-center gap-1"
                          >
                            {loadingReplies[comment.id] ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-500"></div>
                            ) : (
                              <>
                                {showReplies[comment.id] ? 'Hide' : 'View'} {comment.repliesCount}{' '}
                                {comment.repliesCount === 1 ? 'reply' : 'replies'}
                              </>
                            )}
                          </button>
                        )}
                      </div>


                      {/* Reply Form */}
                      {replyingTo === comment.id && (
                        <div className="mt-3">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSubmitReply(comment.id);
                            }}
                            className="flex gap-2"
                          >
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write a reply..."
                              className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                              autoFocus
                            />
                            <button
                              type="submit"
                              disabled={submitting || !replyText.trim()}
                              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2"
                            >
                              {submitting && (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                              )}
                              {submitting ? 'Posting...' : 'Reply'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingTo(null);
                                setReplyText('');
                              }}
                              className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
                            >
                              Cancel
                            </button>
                          </form>
                        </div>
                      )}

                      {/* Replies */}
                      {showReplies[comment.id] && replies[comment.id] && (
                        <div className="mt-3 space-y-2 pl-4 border-l-2 border-white/10">
                          {replies[comment.id].map((reply) => (
                            <div key={reply.id} className="flex gap-2">
                              {reply.user?.profilePicture ? (
                                <img
                                  src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${reply.user.profilePicture}`}
                                  alt="Replier"
                                  className="w-6 h-6 rounded-full object-cover border border-white/20 flex-shrink-0"
                                />
                              ) : (
                                <div className="w-6 h-6 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                  {reply.user?.fullname ? reply.user.fullname.charAt(0).toUpperCase() : 'U'}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="bg-white/5 rounded-lg p-2">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-white font-medium text-xs">
                                      {reply.user?.fullname || 'Anonymous'}
                                    </span>
                                    <span className="text-gray-400 text-xs">
                                      {new Date(reply.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <p className="text-gray-300 text-xs">{reply.content}</p>

                                  {/* 🔴 Reply Actions */}
                                  <div className="mt-1 flex items-center gap-3 text-xs">
                                    <button
                                      disabled={replyLikeLoading[reply.id]}
                                      onClick={() => handleToggleReplyLike(comment.id, reply)}
                                      className={`flex items-center gap-1 transition-colors
    ${reply.isLikedByCurrentUser ? 'text-red-400' : 'text-gray-400 hover:text-red-400'}
    disabled:opacity-50 disabled:cursor-not-allowed`}
                                    >
                                      {replyLikeLoading[reply.id] ? (
                                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-400"></div>
                                      ) : (
                                        '❤️'
                                      )} {reply.likesCount || 0}
                                    </button>

                                  </div>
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
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                💬
              </div>
              <h4 className="text-white font-medium mb-2">No comments yet</h4>
              <p className="text-gray-400 text-sm">Be the first to comment on this post!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Comments;