import { useState, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';

interface LogoUploadProps {
  label: string;
  value: string | null;
  onChange: (file: File | null, preview: string | null) => void;
  error?: string;
  touched?: boolean;
  required?: boolean;
  maxSizeMB?: number;
}

const LogoUpload = ({
  label,
  value,
  onChange,
  error,
  touched = false,
  required = false,
  maxSizeMB = 5
}: LogoUploadProps) => {
  const { isDarkMode } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(value || null);
  const [uploadError, setUploadError] = useState<string>('');
  const hasError = (error || uploadError) && touched;

  const compressImage = (base64String: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Resize if image is too large
        const maxWidth = 500;
        const maxHeight = 500;
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
        }

        // Compress to JPEG with quality 0.8 for better quality
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressedBase64);
      };
      img.onerror = () => {
        // If image fails to load, return original
        resolve(base64String);
      };
      img.src = base64String;
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    
    if (!file) {
      setUploadError('');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file (JPG, PNG, etc.)');
      onChange(null, null);
      return;
    }

    // Validate file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSizeMB) {
      setUploadError(`File size must be less than ${maxSizeMB}MB`);
      onChange(null, null);
      return;
    }

    // Create preview and compress
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const previewUrl = reader.result as string;
        // Compress the image
        const compressedUrl = await compressImage(previewUrl);
        
        // Check compressed size
        const compressedSizeMB = (compressedUrl.length * 0.75) / (1024 * 1024);
        if (compressedSizeMB > 2) {
          setUploadError('Compressed image is still too large. Please use a smaller image.');
          onChange(null, null);
          return;
        }

        setPreview(compressedUrl);
        setUploadError('');
        onChange(file, compressedUrl);
      } catch (err) {
        setUploadError('Failed to process image');
        onChange(null, null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    setPreview(null);
    setUploadError('');
    onChange(null, null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="relative">
      <label className={`block mb-3 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
        <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>

      {preview ? (
        <div className={`relative rounded-xl overflow-hidden border-2 ${isDarkMode ? 'border-white/10' : 'border-gray-300'} p-4`}>
          <div className="flex items-center gap-4">
            <img 
              src={preview} 
              alt="Logo preview" 
              className="w-24 h-24 object-contain rounded-lg"
            />
            <div className="flex-1">
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                Logo uploaded successfully
              </p>
              <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Click to change or remove
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
            hasError
              ? isDarkMode ? 'border-red-500 bg-red-500/10' : 'border-red-500 bg-red-50'
              : isDarkMode ? 'border-white/20 hover:border-pink-500/50 bg-white/5 hover:bg-white/10' : 'border-gray-300 hover:border-pink-500 bg-gray-50 hover:bg-gray-100'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <svg className={`w-12 h-12 mx-auto mb-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <p className={`font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Click to upload logo
          </p>
          <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            PNG, JPG up to {maxSizeMB}MB
          </p>
        </div>
      )}

      {(error || uploadError) && touched && (
        <div className={`flex items-start gap-2 mt-2 px-3 py-2 rounded-lg ${isDarkMode ? 'bg-red-500/10 border border-red-500/30' : 'bg-red-50 border border-red-200'}`}>
          <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-xs text-red-600 dark:text-red-400">{error || uploadError}</span>
        </div>
      )}
    </div>
  );
};

export default LogoUpload;
