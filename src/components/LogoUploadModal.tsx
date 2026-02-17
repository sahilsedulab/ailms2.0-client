import { useState, useRef } from 'react';
import { updateUniversityLogo, updateCollegeLogo } from '../api/organizationApi';
import { useTheme } from '../contexts/ThemeContext';

interface LogoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  organizationId: string;
  organizationType: 'university' | 'college';
  organizationName: string;
  currentLogoUrl?: string;
  onSuccess: (logoUrl: string) => void;
}

const LogoUploadModal = ({
  isOpen,
  onClose,
  organizationId,
  organizationType,
  organizationName,
  currentLogoUrl,
  onSuccess,
}: LogoUploadModalProps) => {
  const { isDarkMode } = useTheme();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(currentLogoUrl || null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setSelectedFile(file);
    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result =
        organizationType === 'university'
          ? await updateUniversityLogo(organizationId, selectedFile)
          : await updateCollegeLogo(organizationId, selectedFile);

      console.log('Logo upload response:', result);

      if (result.success && result.logoUrl) {
        setSuccess('Logo updated successfully!');
        console.log('New logo URL:', result.logoUrl);
        onSuccess(result.logoUrl);
        setTimeout(() => {
          onClose();
          setSelectedFile(null);
          setPreview(currentLogoUrl || null);
        }, 1500);
      } else {
        setError(result.error || 'Failed to upload logo');
      }
    } catch (err) {
      setError('An error occurred while uploading');
      console.error('Upload error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        className={`${
          isDarkMode ? 'bg-gray-900' : 'bg-white'
        } rounded-2xl shadow-2xl max-w-md w-full p-6 animate-bounce-in`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-theme-primary">
            Update {organizationType === 'university' ? 'University' : 'College'} Logo
          </h2>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-all ${
              isDarkMode
                ? 'hover:bg-white/10'
                : 'hover:bg-black/10'
            }`}
          >
            <svg
              className="w-6 h-6 text-theme-secondary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Organization Info */}
        <p className="text-sm text-theme-secondary mb-4">
          {organizationName}
        </p>

        {/* Preview */}
        <div
          className={`mb-6 p-4 rounded-xl border-2 border-dashed ${
            isDarkMode
              ? 'border-white/20 bg-white/5'
              : 'border-black/20 bg-black/5'
          } flex items-center justify-center min-h-[200px]`}
        >
          {preview ? (
            <img
              src={preview}
              alt="Logo preview"
              className="max-w-full max-h-[180px] object-contain"
            />
          ) : (
            <div className="text-center">
              <svg
                className="w-12 h-12 text-theme-secondary mx-auto mb-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-sm text-theme-secondary">
                No image selected
              </p>
            </div>
          )}
        </div>

        {/* File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Select File Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
          className={`w-full mb-4 px-4 py-3 rounded-lg font-medium transition-all ${
            isDarkMode
              ? 'bg-white/10 hover:bg-white/20 text-white'
              : 'bg-black/10 hover:bg-black/20 text-black'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {selectedFile ? 'Change Image' : 'Select Image'}
        </button>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/50">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-4 p-3 rounded-lg bg-green-500/20 border border-green-500/50">
            <p className="text-sm text-green-400">{success}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all ${
              isDarkMode
                ? 'bg-white/10 hover:bg-white/20 text-white'
                : 'bg-black/10 hover:bg-black/20 text-black'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={!selectedFile || isLoading}
            className="flex-1 px-4 py-3 rounded-lg font-medium bg-gradient-to-r from-purple-600 to-cyan-600 text-white hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Uploading...
              </>
            ) : (
              'Upload Logo'
            )}
          </button>
        </div>

        {/* File Info */}
        {selectedFile && (
          <p className="text-xs text-theme-secondary mt-4 text-center">
            {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
          </p>
        )}
      </div>
    </div>
  );
};

export default LogoUploadModal;
