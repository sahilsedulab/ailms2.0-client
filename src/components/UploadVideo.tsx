import React, { useState, useEffect } from 'react';
import { videoApi } from '../api/videoApi';
import { getMyProfile } from '../api/userApi';
import { getMyFacultySubjects, type Subject } from '../api/courseApi';
import type { VideoUploadRequest } from '../api/videoApi';

interface UploadVideoProps {
  onClose: () => void;
  onSuccess: () => void;
}

const UploadVideo: React.FC<UploadVideoProps> = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState<VideoUploadRequest & { subjectId?: string }>({
    title: '',
    description: '',
    division: '',
    semester: '',
    year: '',
    departmentId: '',
    universityId: '',
    subjectId: ''
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Fetch user data on component mount
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await getMyProfile();
        if (response.success && response.data) {
          // Debug: Log user role and permissions
          console.log('🔐 User Role:', response.data.role);
          console.log('🔐 User ID:', response.data.id);
          console.log('🔐 University ID:', response.data.universityId);
          console.log('🔐 Department ID:', response.data.departmentId);
          
          // Pre-fill form with user data
          setFormData(prev => ({
            ...prev,
            universityId: response.data?.universityId || '',
            departmentId: response.data?.departmentId || '',
          }));

          // Fetch subjects assigned to this faculty/HOD
          const subjectsResponse = await getMyFacultySubjects();
          if (subjectsResponse.success && subjectsResponse.subjects) {
            setSubjects(subjectsResponse.subjects);
          }
        } else {
          setError('Failed to load user profile. Please try again.');
        }
      } catch (err) {
        setError('Failed to load user profile. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const validation = videoApi.validateVideoFile(selectedFile);
      if (!validation.isValid) {
        setError(validation.error || 'Invalid file');
        return;
      }
      
      setFile(selectedFile);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a video file to upload');
      return;
    }

    if (!formData.title.trim()) {
      setError('Please enter a video title');
      return;
    }

    if (!formData.description?.trim()) {
      setError('Please enter a video description');
      return;
    }

    if (!formData.subjectId) {
      setError('Please select a subject');
      return;
    }

    if (!formData.universityId || !formData.departmentId) {
      setError('Missing university or department information. Please refresh and try again.');
      return;
    }

    setUploading(true);
    setError('');
    setUploadProgress(0);

    // Update formData with subject ID and empty values for division, semester, year
    // (backend now handles these as optional for subject-based uploads)
    const finalFormData = {
      ...formData,
      courseId: formData.subjectId, // Map subjectId to courseId for API compatibility
      division: JSON.stringify([]), // Empty divisions array for subject-based videos
      semester: '', // Empty semester for subject-based videos
      year: '' // Empty year for subject-based videos
    };

    // Debug: Log form data being sent
    console.log('📤 FORM DATA BEING SENT:');
    console.log('- Title:', finalFormData.title);
    console.log('- Description:', finalFormData.description);
    console.log('- Subject ID:', finalFormData.subjectId);
    console.log('- University ID:', finalFormData.universityId);
    console.log('- Department ID:', finalFormData.departmentId);
    console.log('- Division:', finalFormData.division);
    console.log('- File name:', file.name);
    console.log('- File size:', file.size);

    try {
      // Simulate upload progress (since we can't track actual progress with current setup)
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      await videoApi.uploadVideo(file, finalFormData);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      // Show success for a moment before closing
      setTimeout(() => {
        onSuccess();
      }, 1000);
      
    } catch (error: any) {
      console.error('Video upload error:', error);
      setError(error.response?.data?.message || 'Failed to upload video');
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const getVideoIcon = () => '🎥';

  const formatFileSize = (bytes: number): string => {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 p-4 flex items-center justify-center bg-black/30 dark:bg-black/70 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Upload Video
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
              disabled={uploading || loading}
            >
              ×
            </button>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600 dark:text-gray-400">Loading user data...</span>
            </div>
          ) : (
            /* Form */
            <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Video Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                placeholder="Enter video title..."
                required
                disabled={uploading}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                placeholder="Provide a detailed description of the video content, learning objectives, and any important notes for students..."
                required
                disabled={uploading}
              />
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Subject *
              </label>
              <select
                value={formData.subjectId || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, subjectId: e.target.value }))}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                required
                disabled={uploading}
              >
                <option value="">Select Subject</option>
                {subjects.length > 0 ? (
                  subjects.map(subject => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code} - {subject.name}
                    </option>
                  ))
                ) : (
                  <option disabled>No subjects assigned</option>
                )}
              </select>
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Video File *
              </label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept="video/mp4,video/mpeg,video/quicktime,video/x-msvideo,video/webm"
                  className="hidden"
                  id="video-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="video-upload"
                  className={`cursor-pointer flex flex-col items-center ${uploading ? 'pointer-events-none opacity-50' : ''}`}
                >
                  {file ? (
                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                      <span className="text-2xl">{getVideoIcon()}</span>
                      <div className="text-left">
                        <div className="font-medium">{file.name}</div>
                        <div className="text-sm text-gray-500">
                          {formatFileSize(file.size)} • {file.type}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="text-4xl mb-2">🎥</div>
                      <p className="text-gray-600 dark:text-gray-400 mb-1">
                        Click to select a video file
                      </p>
                      <p className="text-sm text-gray-500">
                        MP4, MPEG, MOV, AVI, WebM (max 500MB)
                      </p>
                    </>
                  )}
                </label>
              </div>
            </div>

            {/* Upload Progress */}
            {uploading && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                    Uploading video...
                  </span>
                  <span className="text-sm text-blue-600 dark:text-blue-400">
                    {uploadProgress}%
                  </span>
                </div>
                <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                  Please don't close this window while uploading...
                </p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
              </div>
            )}

            {/* Info Message */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
              <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                <strong>Note:</strong> Videos thumbnail image will render after 5 minutes.
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={uploading}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading || !file}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <span>📤</span>
                    Upload Video
                  </>
                )}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadVideo;