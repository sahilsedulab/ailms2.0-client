import React, { useState } from 'react';
import type { CreateAudioRequest } from '../api/audioApi';

interface AudioUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (audioData: CreateAudioRequest) => Promise<void>;
  isUploading: boolean;
}

const AudioUploadModal: React.FC<AudioUploadModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isUploading,
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    frequency: 40,
  });
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [coverImagePreview, setCoverImagePreview] = useState<string>('');

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length < 3) {
      newErrors.title = 'Title must be at least 3 characters long';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length < 10) {
      newErrors.description = 'Description must be at least 10 characters long';
    }

    if (formData.frequency < 1 || formData.frequency > 1000) {
      newErrors.frequency = 'Frequency must be between 1 and 1000 Hz';
    }

    if (!audioFile) {
      newErrors.audioFile = 'Audio file is required';
    } else {
      const allowedAudioTypes = ['audio/wav'];
      if (!allowedAudioTypes.includes(audioFile.type)) {
        newErrors.audioFile = 'Please select a valid audio file (WAV)';
      } else if (audioFile.size > 500 * 1024 * 1024) { // 500MB limit
        newErrors.audioFile = 'Audio file size must be less than 500MB';
      }
    }

    if (coverImage) {
      const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedImageTypes.includes(coverImage.type)) {
        newErrors.coverImage = 'Please select a valid image file (JPEG, PNG, GIF, WebP)';
      } else if (coverImage.size > 50 * 1024 * 1024) { // 50MB limit
        newErrors.coverImage = 'Cover image size must be less than 5MB';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'frequency' ? parseInt(value) || 0 : value,
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleCoverImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setCoverImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      
      // Clear error
      if (errors.coverImage) {
        setErrors(prev => ({ ...prev, coverImage: '' }));
      }
    }
  };

  const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAudioFile(file);
      
      // Clear error
      if (errors.audioFile) {
        setErrors(prev => ({ ...prev, audioFile: '' }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !audioFile) return;

    const audioData: CreateAudioRequest = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      frequency: formData.frequency,
      audioFile,
      ...(coverImage && { coverImage }),
    };

    try {
      await onSubmit(audioData);
      handleClose();
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleClose = () => {
    setFormData({ title: '', description: '', frequency: 40 });
    setCoverImage(null);
    setAudioFile(null);
    setCoverImagePreview('');
    setErrors({});
    onClose();
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Upload Audio File
            </h2>
            <button
              onClick={handleClose}
              disabled={isUploading}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl disabled:opacity-50"
            >
              ×
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-140px)] modal-scroll">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              disabled={isUploading}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 ${
                errors.title 
                  ? 'border-red-500 dark:border-red-400' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
              placeholder="Enter audio title"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.title}</p>
            )}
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
              disabled={isUploading}
              rows={4}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 resize-none ${
                errors.description 
                  ? 'border-red-500 dark:border-red-400' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
              placeholder="Enter audio description"
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>
            )}
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Frequency (Hz) *
            </label>
            <input
              type="number"
              name="frequency"
              value={formData.frequency}
              onChange={handleInputChange}
              disabled={isUploading}
              min="1"
              max="1000"
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 ${
                errors.frequency 
                  ? 'border-red-500 dark:border-red-400' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
              placeholder="40"
            />
            {errors.frequency && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.frequency}</p>
            )}
          </div>

          {/* Cover Image */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Cover Image (Optional)
            </label>
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleCoverImageChange}
                  disabled={isUploading}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Supported formats: JPEG, PNG, GIF, WebP (Max: 50MB)
                </p>
                {errors.coverImage && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.coverImage}</p>
                )}
              </div>
              
              {coverImagePreview && (
                <div className="flex-shrink-0">
                  <img
                    src={coverImagePreview}
                    alt="Cover preview"
                    className="w-20 h-20 object-cover rounded-lg border border-gray-300 dark:border-gray-600"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Audio File */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Audio File *
            </label>
            <input
              type="file"
              accept="audio/mp3,audio/wav,audio/mp4,audio/aac,audio/ogg,audio/webm"
              onChange={handleAudioFileChange}
              disabled={isUploading}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Supported formats: MP3, WAV, MP4, AAC, OGG, WebM (Max: 500MB)
            </p>
            {audioFile && (
              <p className="mt-1 text-sm text-green-600 dark:text-green-400">
                Selected: {audioFile.name} ({formatFileSize(audioFile.size)})
              </p>
            )}
            {errors.audioFile && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.audioFile}</p>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isUploading || !audioFile}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            {isUploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Uploading...
              </>
            ) : (
              <>
                <span>📤</span>
                Upload Audio
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AudioUploadModal;