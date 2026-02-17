import { useState, useRef } from 'react';
import { createPost, type CreatePostData } from '../api/postApi';

interface CreatePostProps {
  onPostCreated?: () => void;
  onClose?: () => void;
}

interface UploadProgress {
  isUploading: boolean;
  progress: number;
  message: string;
}

const CreatePost = ({ onPostCreated, onClose }: CreatePostProps) => {
  const [content, setContent] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    isUploading: false,
    progress: 0,
    message: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    // Filter for images and videos only
    const validFiles = files.filter(file => {
      const type = file.type;
      return type.startsWith('image/') || type.startsWith('video/');
    });

    if (validFiles.length !== files.length) {
      setError('Only image and video files are allowed');
      return;
    }

    // Limit to 10 images + 1 video (as per server config)
    const imageFiles = validFiles.filter(f => f.type.startsWith('image/'));
    const videoFiles = validFiles.filter(f => f.type.startsWith('video/'));
    
    if (imageFiles.length > 10) {
      setError('Maximum 10 images allowed');
      return;
    }
    
    if (videoFiles.length > 1) {
      setError('Maximum 1 video allowed');
      return;
    }

    // Check file sizes
    const oversizedFiles = validFiles.filter(file => {
      if (file.type.startsWith('image/')) {
        return file.size > 10 * 1024 * 1024; // 10MB for images
      } else if (file.type.startsWith('video/')) {
        return file.size > 100 * 1024 * 1024; // 100MB for videos
      }
      return false;
    });

    if (oversizedFiles.length > 0) {
      setError('File size too large. Images: max 10MB, Videos: max 100MB');
      return;
    }

    setSelectedFiles(validFiles);
    setError(null);

    // Create previews
    const newPreviews: string[] = [];
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        newPreviews.push(e.target?.result as string);
        if (newPreviews.length === validFiles.length) {
          setPreviews(newPreviews);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim() && selectedFiles.length === 0) {
      setError('Please add some content or select files to share');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Check if there's a video file
      const hasVideo = selectedFiles.some(f => f.type.startsWith('video/'));
      
      if (hasVideo) {
        setUploadProgress({
          isUploading: true,
          progress: 10,
          message: 'Preparing video upload...',
        });
      }

      const postData: CreatePostData = {
        content: content.trim(),
        files: selectedFiles.length > 0 ? selectedFiles : undefined,
      };

      // Update progress for video upload
      if (hasVideo) {
        setUploadProgress({
          isUploading: true,
          progress: 30,
          message: 'Uploading video to YouTube...',
        });
      }

      const result = await createPost(postData);

      if (result.success) {
        // Update progress
        if (hasVideo) {
          setUploadProgress({
            isUploading: true,
            progress: 100,
            message: 'Video uploaded successfully!',
          });
        }

        // Reset form
        setContent('');
        setSelectedFiles([]);
        setPreviews([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        
        // Clear progress after a short delay
        setTimeout(() => {
          setUploadProgress({
            isUploading: false,
            progress: 0,
            message: '',
          });
        }, 1500);
        
        // Notify parent component
        onPostCreated?.();
        onClose?.();
      } else {
        setError(result.error || 'Failed to create post');
        setUploadProgress({
          isUploading: false,
          progress: 0,
          message: '',
        });
      }
    } catch (error) {
      console.error('Error creating post:', error);
      setError('An unexpected error occurred');
      setUploadProgress({
        isUploading: false,
        progress: 0,
        message: '',
      });
    }

    setIsSubmitting(false);
  };

  return (
    <div className="glass-effect rounded-2xl border border-white/10 p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Create Post</h3>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Content Input */}
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind?"
            rows={4}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
          />
        </div>

        {/* File Upload */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className="flex items-center gap-3 p-3 bg-white/5 border border-white/20 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <div>
              <p className="text-white font-medium">Add Photos/Videos</p>
              <p className="text-gray-400 text-sm">Up to 10 images + 1 video (Images: 10MB, Video: 100MB)</p>
            </div>
          </label>
        </div>

        {/* File Previews */}
        {previews.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {previews.map((preview, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square rounded-xl overflow-hidden bg-gray-800">
                  {selectedFiles[index].type.startsWith('image/') ? (
                    <img
                      src={preview}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <video
                      src={preview}
                      className="w-full h-full object-cover"
                      controls={false}
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="absolute top-2 right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/50 rounded text-white text-xs">
                  {selectedFiles[index].type.startsWith('image/') ? '📷' : '🎥'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Upload Progress */}
        {uploadProgress.isUploading && (
          <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <p className="text-blue-400 text-sm font-medium">{uploadProgress.message}</p>
              <span className="text-blue-400 text-xs">{uploadProgress.progress}%</span>
            </div>
            <div className="w-full h-2 bg-blue-500/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-300"
                style={{ width: `${uploadProgress.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex gap-3 pt-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || (!content.trim() && selectedFiles.length === 0)}
            className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            {isSubmitting ? 'Posting...' : 'Share Post'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;