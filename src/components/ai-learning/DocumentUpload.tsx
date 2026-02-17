import { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { uploadDocument } from '../../api/aiDoubt';
import { useTheme } from '../../contexts/ThemeContext';

interface Props {
  onUploadSuccess: (document: { documentId: string; filename: string }) => void;
}

export default function DocumentUpload({ onUploadSuccess }: Props) {
  const { isDarkMode } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) {
      setError('No file selected');
      return;
    }

    if (file.type !== 'application/pdf') {
      setError('Please select a PDF file');
      return;
    }

    setError(null);
    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + 10;
      });
    }, 200);

    try {
      const result = await uploadDocument(file);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (result.success && result.data) {
        setTimeout(() => {
          onUploadSuccess(result.data!);
          setIsUploading(false);
          setUploadProgress(0);
          // Reset file input
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }, 500);
      } else {
        setError(result.error || 'Upload failed');
        setIsUploading(false);
        setUploadProgress(0);
      }
    } catch (err) {
      clearInterval(progressInterval);
      setError('Upload failed. Please try again.');
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${
          isDragging
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : isDarkMode
            ? 'border-gray-600 hover:border-gray-500'
            : 'border-gray-300 hover:border-gray-400'
        } ${isUploading ? 'pointer-events-none' : 'cursor-pointer'}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileSelect}
          className="hidden"
        />

        {isUploading ? (
          <div className="space-y-4">
            <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
              isDarkMode ? 'bg-blue-900/30' : 'bg-blue-100'
            }`}>
              <Upload className="w-8 h-8 text-blue-600 animate-bounce" />
            </div>
            <div className="space-y-2">
              <p className={`text-lg font-semibold ${
                isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>
                Uploading document...
              </p>
              <div className={`w-full rounded-full h-2 ${
                isDarkMode ? 'bg-gray-700' : 'bg-gray-200'
              }`}>
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className={`text-sm ${
                isDarkMode ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {uploadProgress}% complete
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
              isDarkMode ? 'bg-gray-800' : 'bg-gray-100'
            }`}>
              <FileText className={`w-8 h-8 ${
                isDarkMode ? 'text-gray-400' : 'text-gray-600'
              }`} />
            </div>
            <div className="space-y-2">
              <p className={`text-xl font-semibold ${
                isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>
                Upload your document
              </p>
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>
                Drag and drop your file here, or click to browse
              </p>
              <p className={`text-sm ${
                isDarkMode ? 'text-gray-500' : 'text-gray-500'
              }`}>
                Supports PDF files only
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className={`absolute inset-0 border-2 rounded-2xl flex items-center justify-center ${
            isDarkMode
              ? 'bg-red-900/20 border-red-600'
              : 'bg-red-50 border-red-300'
          }`}>
            <div className="text-center space-y-2">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
              <p className={`font-medium ${
                isDarkMode ? 'text-red-400' : 'text-red-700'
              }`}>{error}</p>
              <button
                onClick={() => setError(null)}
                className={`text-sm underline transition-colors ${
                  isDarkMode
                    ? 'text-red-400 hover:text-red-300'
                    : 'text-red-600 hover:text-red-800'
                }`}
              >
                Try again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 text-center">
        <div className={`p-4 rounded-xl ${
          isDarkMode ? 'bg-gray-800' : 'bg-gray-50'
        }`}>
          <FileText className="w-8 h-8 text-red-600 mx-auto mb-2" />
          <p className={`text-sm font-medium ${
            isDarkMode ? 'text-white' : 'text-gray-900'
          }`}>PDF Only</p>
          <p className={`text-xs ${
            isDarkMode ? 'text-gray-400' : 'text-gray-600'
          }`}>Upload PDF documents for AI processing</p>
        </div>
      </div>
    </div>
  );
}