import React, { useState, useEffect } from 'react';
import { videoApi } from '../api/videoApi';
import { getMyProfile } from '../api/userApi';
import type { VideoDetails } from '../api/videoApi';
import type { User } from '../api/userApi';

interface VideoManagerProps {
  onClose: () => void;
}

const VideoManager: React.FC<VideoManagerProps> = ({ onClose }) => {
  const [videos, setVideos] = useState<VideoDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [filters, setFilters] = useState({
    semester: '',
    division: ''
  });
  const [selectedVideo, setSelectedVideo] = useState<VideoDetails | null>(null);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [updatingPrivacy, setUpdatingPrivacy] = useState(false);

  useEffect(() => {
    loadUserAndVideos();
  }, []);

  const loadUserAndVideos = async () => {
    try {
      setLoading(true);
      const userResponse = await getMyProfile();
      if (userResponse.success && userResponse.data) {
        setUser(userResponse.data);
        await loadVideos(userResponse.data.universityId || '');
      } else {
        setError('Failed to load user profile');
      }
    } catch (error: any) {
      console.error('Error loading user data:', error);
      setError('Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const loadVideos = async (universityId: string, semester?: string, division?: string) => {
    if (!universityId) {
      setError('University ID is required');
      return;
    }

    try {
      setLoading(true);
      const response = await videoApi.getAllVideos(universityId, semester, division);
      setVideos(response.data || []);
      setError('');
    } catch (error: any) {
      console.error('Error loading videos:', error);
      setError(error.response?.data?.message || 'Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    if (user?.universityId) {
      loadVideos(user.universityId, filters.semester || undefined, filters.division || undefined);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!confirm('Are you sure you want to delete this video from YouTube? This action cannot be undone.')) {
      return;
    }

    try {
      await videoApi.deleteVideo(videoId);
      setVideos(prev => prev.filter(video => (video.youtubeVideoId || video.id || '') !== videoId));
    } catch (error: any) {
      console.error('Error deleting video:', error);
      alert(error.response?.data?.message || 'Failed to delete video');
    }
  };

  const handleUpdatePrivacy = async (privacyStatus: 'private' | 'unlisted' | 'public') => {
    if (!selectedVideo) return;

    try {
      setUpdatingPrivacy(true);
      await videoApi.updateVideoPrivacy(selectedVideo.youtubeVideoId || selectedVideo.id || '', { privacyStatus });
      
      // Update the video in the list
      setVideos(prev => prev.map(video => 
        (video.youtubeVideoId || video.id) === (selectedVideo.youtubeVideoId || selectedVideo.id)
          ? { ...video, privacyStatus }
          : video
      ));
      
      setShowPrivacyModal(false);
      setSelectedVideo(null);
    } catch (error: any) {
      console.error('Error updating privacy:', error);
      alert(error.response?.data?.message || 'Failed to update video privacy');
    } finally {
      setUpdatingPrivacy(false);
    }
  };

  const getPrivacyBadgeColor = (status: string) => {
    switch (status) {
      case 'public': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'unlisted': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'private': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDuration = (duration: string) => {
    // YouTube duration format: PT4M13S -> 4:13
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return duration;
    
    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading && videos.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="text-gray-900 dark:text-white">Loading videos...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  YouTube Video Manager
                </h2>
                {user && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Managing videos for {user.fullname}
                  </p>
                )}
                
                {/* Filters */}
                <div className="flex gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Semester
                    </label>
                    <select
                      name="semester"
                      value={filters.semester}
                      onChange={handleFilterChange}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    >
                      <option value="">All Semesters</option>
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                      <option value="3">Semester 3</option>
                      <option value="4">Semester 4</option>
                      <option value="5">Semester 5</option>
                      <option value="6">Semester 6</option>
                      <option value="7">Semester 7</option>
                      <option value="8">Semester 8</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Division
                    </label>
                    <select
                      name="division"
                      value={filters.division}
                      onChange={handleFilterChange}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    >
                      <option value="">All Divisions</option>
                      <option value="A">Division A</option>
                      <option value="B">Division B</option>
                      <option value="C">Division C</option>
                      <option value="D">Division D</option>
                    </select>
                  </div>
                  
                  <div className="flex items-end">
                    <button
                      onClick={applyFilters}
                      disabled={loading}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors text-sm"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl ml-4"
              >
                ×
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
                <p className="text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {videos.length === 0 && !loading ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🎥</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  No videos found
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Upload your first video to get started
                </p>
              </div>
            ) : (
              <div className="grid gap-4">
                {videos.map((video) => (
                  <div
                    key={video.youtubeVideoId || video.id}
                    className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 flex gap-4"
                  >
                    {/* Thumbnail */}
                    <div className="flex-shrink-0">
                      {video.thumbnailUrl ? (
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-32 h-24 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-32 h-24 bg-gray-300 dark:bg-gray-600 rounded-lg flex items-center justify-center">
                          <span className="text-2xl">🎥</span>
                        </div>
                      )}
                    </div>

                    {/* Video Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                        {video.title}
                      </h3>
                      {video.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                          {video.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                        {video.duration && (
                          <span>⏱️ {formatDuration(video.duration)}</span>
                        )}
                        {video.viewCount && (
                          <span>👁️ {parseInt(video.viewCount).toLocaleString()} views</span>
                        )}
                        {video.publishedAt && (
                          <span>📅 {formatDate(video.publishedAt)}</span>
                        )}
                      </div>
                    </div>

                    {/* Privacy Status */}
                    <div className="flex-shrink-0">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPrivacyBadgeColor(video.privacyStatus)}`}>
                        {video.privacyStatus}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex-shrink-0 flex gap-2">
                      <a
                        href={video.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
                        title="View on YouTube"
                      >
                        📺 View
                      </a>
                      <button
                        onClick={() => {
                          setSelectedVideo(video);
                          setShowPrivacyModal(true);
                        }}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                        title="Change Privacy"
                      >
                        🔒 Privacy
                      </button>
                      <button
                        onClick={() => handleDeleteVideo(video.youtubeVideoId || video.id || '')}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
                        title="Delete Video"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Privacy Update Modal */}
      {showPrivacyModal && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Update Video Privacy
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Change privacy setting for: <strong>{selectedVideo.title}</strong>
            </p>
            
            <div className="space-y-3 mb-6">
              {[
                { value: 'private', label: 'Private', desc: 'Only you can view' },
                { value: 'unlisted', label: 'Unlisted', desc: 'Anyone with the link can view' },
                { value: 'public', label: 'Public', desc: 'Anyone can search and view' }
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleUpdatePrivacy(option.value as any)}
                  disabled={updatingPrivacy}
                  className={`w-full p-3 text-left rounded-lg border transition-colors ${
                    selectedVideo.privacyStatus === option.value
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  } disabled:opacity-50`}
                >
                  <div className="font-medium text-gray-900 dark:text-white">
                    {option.label}
                    {selectedVideo.privacyStatus === option.value && (
                      <span className="text-blue-600 dark:text-blue-400 ml-2">✓ Current</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {option.desc}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowPrivacyModal(false);
                  setSelectedVideo(null);
                }}
                disabled={updatingPrivacy}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            </div>

            {updatingPrivacy && (
              <div className="mt-4 flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span>Updating privacy...</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default VideoManager;