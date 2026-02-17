import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { storyApi, type StoryLike } from '../api/storyApi';

interface StoryLikesModalProps {
  storyId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const StoryLikesModal: React.FC<StoryLikesModalProps> = ({
  storyId,
  isOpen,
  onClose
}) => {
  const [likes, setLikes] = useState<StoryLike[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchLikes = async (pageNum: number = 1, reset: boolean = true) => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const response = await storyApi.getStoryLikes(storyId, pageNum, 20);

      const newLikes = response.likes || [];

      if (reset) {
        setLikes(newLikes);
      } else {
        setLikes(prev => [...prev, ...newLikes]);
      }

      setHasMore(pageNum < response.totalPages);
      setPage(pageNum);
    } catch (err: any) {
      setError(err.message || 'Failed to load likes');
      console.error('Error fetching story likes:', err);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    if (isOpen) {
      // Reset state and immediately load first page of likes
      setLikes([]);
      setError(null);
      setPage(1);
      setHasMore(true);
      fetchLikes(1, true);
    }
  }, [isOpen]);


  const loadMore = () => {
    if (hasMore && !loading) {
      fetchLikes(page + 1, false);
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center"
      style={{ zIndex: 1000000 }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full mx-4 max-h-96 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Story Likes ({likes.length})
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="max-h-80 overflow-y-auto">
          {loading && likes.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">Loading likes...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <p className="text-red-500 mb-4">{error}</p>
              <div className="pt-4">
                <button
                  onClick={() => fetchLikes(1, true)}
                  disabled={loading}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Retrying...' : 'Try Again'}
                </button>
              </div>
            </div>
          ) : likes.length > 0 ? (
            <div className="p-4 space-y-3">
              {likes.map((like) => (
                <div key={like.id} className="flex items-center space-x-3">
                  {like.user.profilePicture ? (
                    <img
                      src={`${import.meta.env.VITE_API_URL}/${like.user.profilePicture}`}
                      alt="User"
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold">
                      {(like.user.user?.fullname || like.user.username || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-gray-900 dark:text-white font-medium text-sm">
                      {like.user.user?.fullname || like.user.username || 'Unknown User'}
                    </p>
                    <p className="text-gray-500 dark:text-gray-400 text-xs">
                      @{like.user.username || 'unknown'}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-1">
                      <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                    </div>
                    <p className="text-gray-400 text-xs mt-1">
                      {new Date(like.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
              
              {/* Load More Button */}
              {hasMore && (
                <div className="text-center pt-4">
                  <button
                    onClick={loadMore}
                    disabled={loading}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Loading...' : 'Load More'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <h4 className="text-gray-900 dark:text-white font-medium mb-1">No likes yet</h4>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Be the first to like this story!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};