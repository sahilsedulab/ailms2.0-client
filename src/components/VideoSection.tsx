import React, { useState, useEffect, useMemo } from 'react';
import { videoApi } from '../api/videoApi';
import { getMyProfile } from '../api/userApi';
import type { VideoDetails } from '../api/videoApi';
import type { User } from '../api/userApi';
import UploadVideo from './UploadVideo';
import VideoManager from './VideoManager';
import VideoCard from './VideoCard';

interface VideoSectionProps {
  userRole?: string;
}

const VideoSection: React.FC<VideoSectionProps> = ({ userRole }) => {
  const [videos, setVideos] = useState<VideoDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [filteredVideos, setFilteredVideos] = useState<VideoDetails[]>([]);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showManagerModal, setShowManagerModal] = useState(false);

  // ✅ NEW: player modal with custom controls
  const [playingVideo, setPlayingVideo] = useState<VideoDetails | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [iframeRef, setIframeRef] = useState<HTMLIFrameElement | null>(null);
  const [timeUpdateInterval, setTimeUpdateInterval] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // ✏️ Edit Video States
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editingVideo, setEditingVideo] = useState<VideoDetails | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [updating, setUpdating] = useState(false);


  // Student filtering states - Remove these as students won't have filter options
  // const [selectedSemester, setSelectedSemester] = useState<string>('all');
  // const [selectedDivision, setSelectedDivision] = useState<string>('all');

  // Calculate dimensions for iframe height manipulation (iOS 12.2+ compatibility)
  const videoDimensions = useMemo(() => {
    const maxWidth = Math.min(window.innerWidth * 0.9, 1024); // max-w-4xl equivalent
    const videoHeight = maxWidth * (9 / 16); // Standard 16:9 aspect ratio
    const iframeHeight = maxWidth * 1.7; // Make iframe taller to hide YouTube branding
    const overlayHeight = (iframeHeight - videoHeight) / 2; // Height of top/bottom overlays

    return {
      maxWidth,
      videoHeight,
      iframeHeight,
      overlayHeight
    };
  }, []);

  // Role-based permissions - More robust role detection
  const isStudent = userRole === 'student' || (user && user.role === 'student');
  const canUploadVideos = !isStudent && userRole &&
    ['faculty', 'hod', 'college_admin', 'university_admin', 'super_admin','faculty'].includes(userRole);
  const canManageVideos = !isStudent && userRole &&
    ['hod', 'college_admin', 'university_admin', 'super_admin','faculty'].includes(userRole);

  const canEditVideos = !isStudent && userRole &&
    ['hod', 'college_admin', 'university_admin', 'super_admin','faculty'].includes(userRole);

  // Debug logging
  useEffect(() => {
    console.log('Role Detection Debug:', {
      userRole,
      userFromAPI: user?.role,
      isStudent,
      canUploadVideos,
      canManageVideos
    });
  }, [userRole, user, isStudent, canUploadVideos, canManageVideos]);

  useEffect(() => {
    loadUserAndVideos();
  }, []);

  // Clean CSS for iframe height manipulation approach with reduced blur
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      /* Video player container with overflow hidden */
      .video-player-container {
        position: relative;
        background: #000;
        border-radius: 8px;
        overflow: hidden;
        width: 100%;
        height: ${videoDimensions.videoHeight}px;
      }
      
      /* Iframe positioned to hide YouTube branding */
      .youtube-iframe {
        position: absolute;
        top: -${videoDimensions.overlayHeight}px;
        left: 0;
        width: 100%;
        height: ${videoDimensions.iframeHeight}px;
        border: none;
        border-radius: 8px;
      }
      
      /* Reduced blur header overlay */
      .video-header-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: ${videoDimensions.overlayHeight}px;
        background: linear-gradient(to bottom, rgba(0,0,0,0.3), transparent);
        z-index: 10;
        pointer-events: none;
      }
      
      /* Reduced blur footer overlay */
      .video-footer-overlay {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: ${videoDimensions.overlayHeight}px;
        background: linear-gradient(to top, rgba(0,0,0,0.3), transparent);
        z-index: 10;
        pointer-events: none;
      }
      
      /* Custom video controls styling */
      .custom-video-controls {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: linear-gradient(to top, rgba(0,0,0,0.8), transparent);
        padding: 20px;
        z-index: 30;
        transition: opacity 0.3s ease;
      }
      
      .custom-video-controls.hidden {
        opacity: 0;
        pointer-events: none;
      }
      
      .progress-bar {
        width: 100%;
        height: 4px;
        background: rgba(255,255,255,0.3);
        border-radius: 2px;
        cursor: pointer;
        margin-bottom: 10px;
      }
      
      .progress-fill {
        height: 100%;
        background: #ff0000;
        border-radius: 2px;
        transition: width 0.1s ease;
      }
      
      .control-button {
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        cursor: pointer;
        transition: background 0.2s ease;
        margin-right: 8px;
      }
      
      .control-button:hover {
        background: rgba(255,255,255,0.3);
      }
      
      .volume-slider {
        width: 80px;
        margin-left: 10px;
      }
      
      .time-display {
        color: white;
        font-size: 14px;
        margin-left: auto;
        font-family: 'Courier New', monospace;
        font-weight: 500;
        background: rgba(0,0,0,0.5);
        padding: 4px 8px;
        border-radius: 4px;
        min-width: 100px;
        text-align: center;
      }
      
      .current-time {
        color: #ffffff;
      }
      
      .time-separator {
        color: #cccccc;
        margin: 0 2px;
      }
      
      .total-time {
        color: #cccccc;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, [videoDimensions]);

  const loadUserAndVideos = async () => {
    try {
      setLoading(true);
      const userResponse = await getMyProfile();
      if (userResponse.success && userResponse.data) {
        setUser(userResponse.data);
        await loadVideosForUser(userResponse.data);
      }
    } catch {
      // Error handling can be added here if needed
    } finally {
      setLoading(false);
    }
  };

  const loadVideosForUser = async (userData: User) => {
    try {
      let response;

      // Check if user is student based on role from API data
      const userIsStudent = userData.role === 'student';

      if (userIsStudent) {
        // For students, we need to get videos for their course's subjects
        // Since students have courseId, we'll pass that to the backend
        // The backend will need to find all subjects for that course and return matching videos
        console.log(`Loading videos for student - Course: ${userData.courseId}`);
        response = await videoApi.getAllVideos(
          userData.universityId || '', 
          undefined,
          undefined,
          undefined,
          userData.courseId // Pass courseId for students (backend will map to subjects)
        );
      } else {
        // For faculty and admins, get all videos
        console.log('Loading all videos for faculty/admin');
        response = await videoApi.getAllVideos(userData.universityId || '');
      }

      console.log('Loaded videos:', response.data?.length || 0);
      setVideos(response.data || []);

      // For students, videos are already filtered by backend, so just set them
      // For faculty/admin, show all videos
      setFilteredVideos(response.data || []);
    } catch (error: any) {
      console.error('Failed to load videos:', error.response?.data?.message || error.message);
    }
  };

  // Filter videos for students based on exact semester, year, and division match
// Note: This function is currently unused as filtering is now done on the backend
/*
const filterVideosForStudent = (allVideos: VideoDetails[], userData: User) => {
  if (userData.role !== 'student') {
    setFilteredVideos(allVideos);
    return;
  }

  const filtered = allVideos.filter(video => {
    // Check year match
    const yearMatch = video.year === userData.year;

    // Check semester match
    const semesterMatch = String(video.semester) === String(userData.semester);

    // Check division match - video.division is now an array
    let divisionMatch = false;
    if (video.division && Array.isArray(video.division) && userData.division) {
      divisionMatch = video.division.some(div => 
        String(div).toUpperCase() === String(userData.division).toUpperCase()
      );
    }

    console.log(`Video: ${video.title}`, {
      videoYear: video.year,
      videoSemester: video.semester,
      videoDivision: video.division,
      studentYear: userData.year,
      studentSemester: userData.semester,
      studentDivision: userData.division,
      yearMatch,
      semesterMatch,
      divisionMatch,
      included: yearMatch && semesterMatch && divisionMatch
    });

    return yearMatch && semesterMatch && divisionMatch;
  });

  console.log(`Filtered ${filtered.length} videos out of ${allVideos.length} for student`);
  setFilteredVideos(filtered);
};
*/


  // Student-only YouTube video download
  const handleDownloadVideo = async (videoId: string) => {
    try {
      setDownloadingId(videoId);
      await videoApi.downloadYoutubeVideo(videoId);
    } catch (error: any) {
      alert(error.message || 'Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  // Apply filtering when user data or videos change
  useEffect(() => {
    if (user) {
      if (user.role === 'student') {
        // For students: Videos are already filtered by backend based on course->subjects mapping
        // No additional filtering needed on client side
        setFilteredVideos(videos);
        console.log(`Showing ${videos.length} videos for student with course ${user.courseId}`);
      } else {
        // For faculty/admin: Show all videos
        setFilteredVideos(videos);
      }
    }
  }, [videos, user]);

  const handleDeleteVideo = async (videoId: string) => {
    if (!confirm('Delete this video?')) return;
    await videoApi.deleteVideo(videoId);
    setVideos(prev => prev.filter(v => (v.youtubeVideoId || v.id) !== videoId));
  };

  const handleEditVideo = async (videoId: string) => {
    if (!videoId) return;

    try {
      setEditLoading(true);
      setShowEditModal(true);
      setEditingVideoId(videoId);

      const res = await videoApi.getVideoDetails(videoId);

      if (res?.data) {
        setEditingVideo(res.data);
      }
    } catch (error: any) {
      alert(error?.message || 'Failed to fetch video details');
      setShowEditModal(false);
    } finally {
      setEditLoading(false);
    }
  };

  // Enhanced time formatting function with fallback
  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';

    const totalSeconds = Math.floor(seconds);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
  };

  // Parse duration from video metadata as fallback
  const parseDurationFromMetadata = (durationString: string) => {
    if (!durationString) return 0;

    // Parse ISO 8601 duration format (PT1H2M3S)
    const match = durationString.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (match) {
      const hours = parseInt(match[1] || '0');
      const minutes = parseInt(match[2] || '0');
      const seconds = parseInt(match[3] || '0');
      return hours * 3600 + minutes * 60 + seconds;
    }
    return 0;
  };

  // Set fallback duration from video metadata
  useEffect(() => {
    if (playingVideo && playingVideo.duration && !duration) {
      const fallbackDuration = parseDurationFromMetadata(playingVideo.duration);
      if (fallbackDuration > 0) {
        setDuration(fallbackDuration);
        console.log('Using fallback duration:', fallbackDuration);
      }
    }
  }, [playingVideo, duration]);

  const handlePlayPause = () => {
    if (iframeRef && iframeRef.contentWindow) {
      const command = isPlaying ? 'pauseVideo' : 'playVideo';
      iframeRef.contentWindow.postMessage(`{"event":"command","func":"${command}","args":""}`, '*');
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (iframeRef && iframeRef.contentWindow && duration > 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = clickX / rect.width;
      const seekTime = percentage * duration;

      iframeRef.contentWindow.postMessage(`{"event":"command","func":"seekTo","args":[${seekTime}, true]}`, '*');
      setCurrentTime(seekTime);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (iframeRef && iframeRef.contentWindow) {
      iframeRef.contentWindow.postMessage(`{"event":"command","func":"setVolume","args":[${newVolume * 100}]}`, '*');
    }
  };

  // Start time tracking when video plays with better API calls
  const startTimeTracking = () => {
    if (timeUpdateInterval) {
      clearInterval(timeUpdateInterval);
    }

    const interval = window.setInterval(() => {
      if (iframeRef && iframeRef.contentWindow) {
        // Request current time and duration
        iframeRef.contentWindow.postMessage('{"event":"command","func":"getCurrentTime","args":""}', '*');
        if (!duration || duration === 0) {
          iframeRef.contentWindow.postMessage('{"event":"command","func":"getDuration","args":""}', '*');
        }
      }
    }, 250); // Update every 500ms for smoother updates

    setTimeUpdateInterval(interval);
  };

  // Stop time tracking when video pauses
  const stopTimeTracking = () => {
    if (timeUpdateInterval) {
      clearInterval(timeUpdateInterval);
      setTimeUpdateInterval(null);
    }
  };

  // Auto-hide controls with better logic
  useEffect(() => {
    let timeout: number;

    const resetTimeout = () => {
      clearTimeout(timeout);
      setShowControls(true);
      timeout = window.setTimeout(() => {
        if (isPlaying) {
          setShowControls(false);
        }
      }, 4000); // Increased to 4 seconds
    };

    if (playingVideo && isPlaying) {
      resetTimeout();

      const handleMouseMove = () => {
        if (isPlaying) {
          resetTimeout();
        }
      };

      const handleClick = () => {
        if (isPlaying) {
          resetTimeout();
        }
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('click', handleClick);

      return () => {
        clearTimeout(timeout);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('click', handleClick);
      };
    } else if (playingVideo) {
      // Always show controls when paused
      setShowControls(true);
    }
  }, [playingVideo, isPlaying]);

  useEffect(() => {
    if (editingVideo) {
      setEditTitle(editingVideo.title || '');
      setEditDescription(editingVideo.description || '');
    }
  }, [editingVideo]);

  // Enhanced YouTube player event listener with better API handling
  // useEffect(() => {
  //   const handleMessage = (event: MessageEvent) => {
  //     if (event.origin !== 'https://www.youtube.com' && event.origin !== 'https://www.youtube-nocookie.com') return;

  //     try {
  //       let data;
  //       if (typeof event.data === 'string') {
  //         data = JSON.parse(event.data);
  //       } else {
  //         data = event.data;
  //       }

  //       console.log('YouTube API message:', data); // Debug log

  //       // Handle different YouTube API events
  //       if (data.event === 'onStateChange') {
  //         const playerState = data.info;
  //         console.log('Player state changed:', playerState); // Debug log

  //         switch (playerState) {
  //           case -1: // unstarted
  //             setIsPlaying(false);
  //             stopTimeTracking();
  //             break;
  //           case 0: // ended
  //             setIsPlaying(false);
  //             stopTimeTracking();
  //             setCurrentTime(duration);
  //             break;
  //           case 1: // playing
  //             setIsPlaying(true);
  //             startTimeTracking();
  //             break;
  //           case 2: // paused
  //             setIsPlaying(false);
  //             stopTimeTracking();
  //             break;
  //           case 3: // buffering
  //             // Keep current state
  //             break;
  //           case 5: // video cued
  //             setIsPlaying(false);
  //             stopTimeTracking();
  //             break;
  //         }
  //       } else if (data.event === 'infoDelivery' && data.info) {
  //         // Handle info delivery events
  //         if (data.info.currentTime !== undefined) {
  //           setCurrentTime(data.info.currentTime);
  //         }
  //         if (data.info.duration !== undefined && data.info.duration > 0) {
  //           setDuration(data.info.duration);
  //         }
  //       } else if (data.event === 'initialDelivery' && data.info) {
  //         // Handle initial video info
  //         if (data.info.duration && data.info.duration > 0) {
  //           setDuration(data.info.duration);
  //         }
  //         if (data.info.currentTime !== undefined) {
  //           setCurrentTime(data.info.currentTime);
  //         }
  //       }

  //       // Handle direct function responses (getCurrentTime, getDuration)
  //       if (typeof data === 'number' && data >= 0) {
  //         // If we don't have duration yet and this is a large number, it's probably duration
  //         if (!duration && data > 10) {
  //           setDuration(data);
  //         } else if (duration > 0 && data <= duration) {
  //           // This is probably current time
  //           setCurrentTime(data);
  //         }
  //       }
  //     } catch (error) {
  //       console.error('Error parsing YouTube message:', error);
  //     }
  //   };

  //   window.addEventListener('message', handleMessage);
  //   return () => {
  //     window.removeEventListener('message', handleMessage);
  //     if (timeUpdateInterval) {
  //       clearInterval(timeUpdateInterval);
  //     }
  //   };
  // }, [duration, timeUpdateInterval]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== "https://www.youtube.com" &&
        event.origin !== "https://www.youtube-nocookie.com"
      ) return;

      try {
        const data =
          typeof event.data === "string"
            ? JSON.parse(event.data)
            : event.data;

        if (data.event === "onStateChange") {
          const state = data.info;

          if (state === 0) {
            setIsPlaying(false);

            // Snap to exact duration
            setCurrentTime(duration);
          }

          if (state === 1) setIsPlaying(true);
          if (state === 2) setIsPlaying(false);
        }

        if (data.event === "infoDelivery" && data.info) {
          if (typeof data.info.currentTime === "number") {
            setCurrentTime(data.info.currentTime);
          }

          if (typeof data.info.duration === "number") {
            setDuration(data.info.duration);
          }
        }
      } catch (e) {}
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []); // ✅ EMPTY



  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="p-8">
          {/* Loading Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center animate-pulse">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 6a2 2 0 012-2h6l2 2h6a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM5 8a1 1 0 011-1h1a1 1 0 010 2H6a1 1 0 01-1-1zm6 1a1 1 0 100 2h3a1 1 0 100-2H11z" />
                </svg>
              </div>
              <div>
                <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse mb-2"></div>
                <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="h-10 w-32 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
              <div className="h-10 w-32 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
            </div>
          </div>

          {/* Loading Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200 dark:bg-gray-600"></div>
                <div className="p-4 space-y-3">
                  <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-3/4"></div>
                  <div className="flex gap-4">
                    <div className="h-4 w-16 bg-gray-200 dark:bg-gray-600 rounded"></div>
                    <div className="h-4 w-16 bg-gray-200 dark:bg-gray-600 rounded"></div>
                    <div className="h-4 w-16 bg-gray-200 dark:bg-gray-600 rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const handleUpdateVideo = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingVideoId) return;

    try {
      setUpdating(true);

      await videoApi.updateVideoMetadata(editingVideoId, {
        title: editTitle,
        description: editDescription,
      });

      // 🔥 Update UI instantly (no reload)
      setVideos(prev =>
        prev.map(v =>
          (v.youtubeVideoId || v.id) === editingVideoId
            ? { ...v, title: editTitle, description: editDescription }
            : v
        )
      );

      setFilteredVideos(prev =>
        prev.map(v =>
          (v.youtubeVideoId || v.id) === editingVideoId
            ? { ...v, title: editTitle, description: editDescription }
            : v
        )
      );

      // Close modal
      setShowEditModal(false);
      setEditingVideo(null);
      setEditingVideoId(null);
    } catch (error: any) {
      alert(error?.message || 'Failed to update video');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      {/* Enhanced Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">

            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Edit Video</h2>
                    <p className="text-white/80 text-sm">Update video title and description</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingVideo(null);
                  }}
                  className="w-8 h-8 bg-white/20 hover:bg-white/30 text-white rounded-lg flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {editLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="text-center">
                    <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-gray-400">Loading video details...</p>
                  </div>
                </div>
              ) : editingVideo ? (
                <form className="space-y-6" onSubmit={handleUpdateVideo}>
                  {/* Video Preview */}
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                    <div className="flex items-center space-x-4">
                      {editingVideo.thumbnailUrl ? (
                        <img
                          src={editingVideo.thumbnailUrl}
                          alt={editingVideo.title}
                          className="w-20 h-12 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-20 h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex items-center justify-center">
                          <svg className="w-6 h-6 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M2 6a2 2 0 012-2h6l2 2h6a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                          </svg>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          Current: {editingVideo.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Video ID: {editingVideo.youtubeVideoId || editingVideo.id}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Title Field */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Video Title
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-all duration-200"
                      placeholder="Enter video title"
                      required
                    />
                  </div>

                  {/* Description Field */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      rows={4}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-all duration-200"
                      placeholder="Enter video description"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="px-6 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updating}
                      className={`px-8 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 ${updating
                          ? 'bg-gray-400 cursor-not-allowed text-white'
                          : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
                        }`}
                    >
                      {updating ? (
                        <>
                          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Updating...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Update Video
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Enhanced Header Section */}
        <div className="relative bg-gradient-to-br from-red-500 via-pink-500 to-purple-600 p-8">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-black/10">
            <div className="absolute inset-0" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}></div>
          </div>

          <div className="relative z-10">
            <div className="flex justify-between items-start mb-1">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <svg className="w-8 h-8 !text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h6l2 2h6a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM5 8a1 1 0 011-1h1a1 1 0 010 2H6a1 1 0 01-1-1zm6 1a1 1 0 100 2h3a1 1 0 100-2H11z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-3xl font-bold !text-white mb-1">Video Library</h2>
                  <p className="text-white/80 text-lg">
                    {user?.role === 'student' ? 'Your Learning Content' : 'Manage Educational Videos'}
                  </p>
                </div>
              </div>

              {/* Admin Controls - Enhanced Design */}
              {user && user.role !== 'student' && !isStudent && (
                <div className="flex gap-3">
                  {canUploadVideos && (
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="group px-6 py-3 bg-white/20 backdrop-blur-sm !text-white rounded-xl hover:bg-white/30 transition-all duration-300 flex items-center gap-2 border border-white/20 hover:border-white/40 hover:scale-105"
                    >
                      <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      Upload Video
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-8">
          {filteredVideos.length === 0 ? (
            <div className="text-center py-16">
              {/* Enhanced Empty State */}
              <div className="max-w-md mx-auto">
                <div className="relative mb-8">
                  <div className="w-32 h-32 mx-auto bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-full flex items-center justify-center">
                    <svg className="w-16 h-16 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  {user?.role === 'student' ? 'No Videos Available' : 'No Videos Uploaded Yet'}
                </h3>

                <p className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed">
                  {user?.role === 'student'
                    ? `No videos are currently available for your academic profile${user.year ? ` (Year ${user.year}` : ''}${user.semester ? `, Semester ${user.semester}` : ''}${user.division ? `, Division ${user.division}` : ''}${user.year || user.semester || user.division ? ')' : ''}. Videos will appear here when faculty upload educational content for your class.`
                    : 'Start building your video library by uploading educational content for your students. Videos will be organized by year, semester and division for easy access.'
                  }
                </p>

                {/* Call to Action for Non-Students */}
                {user && user.role !== 'student' && !isStudent && canUploadVideos && (
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-red-500 to-pink-600 text-white font-semibold rounded-xl hover:from-red-600 hover:to-pink-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Upload Your First Video
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Video Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredVideos.map((video, index) => (
                  <div
                    key={video.youtubeVideoId || video.id || index}
                    className="animate-fade-in"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <VideoCard
                      video={video}
                      onPlay={() => setPlayingVideo(video)}
                      onEdit={canEditVideos ? (id) => handleEditVideo(id): undefined}
                      onDelete={canManageVideos ? handleDeleteVideo : undefined}
                      showActions={!!canManageVideos}
                      // showDownload={user?.role === 'student' || user?.role === 'hod'}
                      downloading={downloadingId === (video.youtubeVideoId || video.id)}
                      onDownload={() => {
                        const id = video.youtubeVideoId ?? video.id;
                        if (!id) return;
                        handleDownloadVideo(id);
                      }}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Video Player Modal with Custom Controls */}
      {playingVideo && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50">
          <div className="relative bg-black rounded-lg" style={{ width: videoDimensions.maxWidth }}>
            {/* Custom Header with reduced blur */}
            <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/60 to-transparent p-4 z-20 rounded-t-lg">
              <div className="flex justify-between items-center">
                <div className="text-white">
                  <h3 className="text-lg font-semibold">{playingVideo.title}</h3>
                  <div className="text-sm text-gray-300 mt-1">
                    {playingVideo.description && (
                      <p className="line-clamp-1">{playingVideo.description}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setPlayingVideo(null);
                    setIsPlaying(false);
                    setCurrentTime(0);
                    setDuration(0);
                    stopTimeTracking();
                  }}
                  className="text-white hover:text-gray-300 text-xl font-bold bg-black/50 rounded-full w-10 h-10 flex items-center justify-center transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Video Player Container with Height Manipulation */}
            <div
              className="video-player-container"
              onMouseEnter={() => setShowControls(true)}
              onMouseLeave={() => {
                if (isPlaying) {
                  setTimeout(() => setShowControls(false), 1000);
                }
              }}
              onClick={(e) => {
                // Only toggle controls if clicking on the video area, not on controls
                if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('video-header-overlay') || (e.target as HTMLElement).classList.contains('video-footer-overlay')) {
                  if (isPlaying) {
                    setShowControls(!showControls);
                  } else {
                    handlePlayPause();
                  }
                }
              }}
            >
              {/* Reduced blur header overlay */}
              <div className="video-header-overlay"></div>

              {/* YouTube iframe with better API integration */}
              <iframe
                ref={setIframeRef}
                className="youtube-iframe"
                src={`https://www.youtube-nocookie.com/embed/${playingVideo.youtubeVideoId}?autoplay=1&controls=0&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&cc_load_policy=0&fs=0&disablekb=1&playsinline=1&enablejsapi=1&origin=${window.location.origin}&widgetid=1`}
                allow="autoplay; encrypted-media"
                onLoad={() => {
                  console.log('YouTube iframe loaded');
                  // Initialize player and get duration with delays for API readiness
                  setIsPlaying(true);

                  if (iframeRef?.contentWindow) {
                    // 🔥 REQUIRED handshake
                    iframeRef.contentWindow.postMessage(
                      JSON.stringify({
                        event: "listening",
                        id: 1,
                        channel: "widget"
                      }),
                      "*"
                    );
                  }
                  startTimeTracking();

                  // Multiple attempts to get video info as API becomes ready
                  // setTimeout(() => {
                  //   if (iframeRef && iframeRef.contentWindow) {
                  //     iframeRef.contentWindow.postMessage('{"event":"command","func":"getDuration","args":""}', '*');
                  //     iframeRef.contentWindow.postMessage('{"event":"command","func":"getCurrentTime","args":""}', '*');
                  //   }
                  // }, 1000);

                  // setTimeout(() => {
                  //   if (iframeRef && iframeRef.contentWindow) {
                  //     iframeRef.contentWindow.postMessage('{"event":"command","func":"getDuration","args":""}', '*');
                  //     startTimeTracking();
                  //   }
                  // }, 2000);

                  // setTimeout(() => {
                  //   if (iframeRef && iframeRef.contentWindow) {
                  //     iframeRef.contentWindow.postMessage('{"event":"command","func":"getDuration","args":""}', '*');
                  //   }
                  // }, 3000);
                }}
              />

              {/* Reduced blur footer overlay */}
              <div className="video-footer-overlay"></div>

              {/* Custom Video Controls */}
              <div className={`custom-video-controls ${!showControls ? 'hidden' : ''}`}>
                {/* Progress Bar */}
                <div className="progress-bar" onClick={handleSeek}>
                  <div
                    className="progress-fill"
                    style={{ width: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%' }}
                  ></div>
                </div>

                {/* Control Buttons and Info */}
                <div className="flex items-center">
                  {/* Play/Pause Button */}
                  <button
                    className="control-button text-lg"
                    onClick={handlePlayPause}
                  >
                    {isPlaying ? '⏸️' : '▶️'}
                  </button>

                  {/* Volume Control */}
                  <div className="flex items-center">
                    <span className="text-white text-sm mr-2">🔊</span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={volume}
                      onChange={handleVolumeChange}
                      className="volume-slider"
                    />
                  </div>

                  {/* Video Stats */}
                  <div className="flex items-center ml-4 text-white text-sm">
                    {playingVideo.viewCount && (
                      <span className="mr-4">👁 {parseInt(playingVideo.viewCount).toLocaleString()}</span>
                    )}
                    {playingVideo.likeCount && (
                      <span className="mr-4">👍 {parseInt(playingVideo.likeCount).toLocaleString()}</span>
                    )}
                  </div>

                  {/* Time Display with better formatting */}
                  <div className="time-display">
                    <span className="current-time">{formatTime(currentTime)}</span>
                    <span className="time-separator"> / </span>
                    <span className="total-time">{formatTime(duration)}</span>
                  </div>
                </div>
              </div>

              {/* Center Play Button (when paused) */}
              {!isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center z-25">
                  <button
                    onClick={handlePlayPause}
                    className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white text-3xl hover:bg-white/30 transition-all duration-300 hover:scale-110"
                  >
                    ▶️
                  </button>
                </div>
              )}


            </div>
          </div>
        </div>
      )}

      {/* Upload and Manage Modals - Only for Non-Students */}
      {user && user.role !== 'student' && showUploadModal && (
        <UploadVideo onClose={() => setShowUploadModal(false)} onSuccess={loadUserAndVideos} />
      )}

      {user && user.role !== 'student' && showManagerModal && (
        <VideoManager onClose={() => setShowManagerModal(false)} />
      )}
    </>
  );
};

export default VideoSection;
