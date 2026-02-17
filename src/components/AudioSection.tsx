import React, { useState, useEffect } from 'react';
import { audioApi, type AudioFile, type CreateAudioRequest } from '../api/audioApi';
import AudioCard from './AudioCard';
import AudioUploadModal from './AudioUploadModal';

interface AudioSectionProps {
  userRole: 'super_admin' | 'student' | 'faculty' | 'hod';
}

const AudioSection: React.FC<AudioSectionProps> = ({ userRole }) => {
  const [audios, setAudios] = useState<AudioFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadAudios();
  }, []);

  const loadAudios = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await audioApi.getAllAudios();
      
      if (response.data) {
        setAudios(response.data);
      } else {
        setError(response.message || 'Failed to load audio files');
      }
    } catch (error: any) {
      console.error('Error loading audios:', error);
      setError('Failed to load audio files. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadAudio = async (audioData: CreateAudioRequest) => {
    try {
      setIsUploading(true);
      const response = await audioApi.uploadAudio(audioData);
      
      if (response.data) {
        // Refresh the audio list
        await loadAudios();
        setShowUploadModal(false);
      } else {
        throw new Error(response.message || 'Upload failed');
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      setError(error.message || 'Failed to upload audio file');
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAudio = async (audioId: number) => {
    if (!confirm('Are you sure you want to delete this audio file? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await audioApi.deleteAudio(audioId);
      
      if (response.message) {
        // Remove from local state
        setAudios(prev => prev.filter(audio => audio.id !== audioId));
      } else {
        setError('Failed to delete audio file');
      }
    } catch (error: any) {
      console.error('Delete error:', error);
      setError('Failed to delete audio file');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Audio Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {userRole === 'super_admin' 
              ? 'Manage and upload audio files for the platform'
              : 'Browse and listen to available audio files'
            }
          </p>
        </div>
        
        {userRole === 'super_admin' && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <span>📤</span>
            Upload Audio
          </button>
        )}
      </div>

      {/* Stats */}
      {audios.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <span>📊 Total Audio Files: <strong className="text-gray-900 dark:text-white">{audios.length}</strong></span>
            <span>🎵 Available for listening</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <span className="text-red-600 dark:text-red-400">⚠️</span>
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
          <button
            onClick={() => setError('')}
            className="mt-2 text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="text-gray-600 dark:text-gray-400">Loading audio files...</span>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && audios.length === 0 && !error && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🎵</div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No audio files found
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {userRole === 'super_admin' 
              ? 'Upload your first audio file to get started'
              : 'No audio files are available at the moment'
            }
          </p>
          {userRole === 'super_admin' && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Upload Audio File
            </button>
          )}
        </div>
      )}

      {/* Audio List */}
      {!loading && audios.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {audios.map((audio) => (
            <AudioCard
              key={audio.id}
              audio={audio}
              userRole={userRole}
              onDelete={handleDeleteAudio}
            />
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <AudioUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSubmit={handleUploadAudio}
        isUploading={isUploading}
      />
    </div>
  );
};

export default AudioSection;