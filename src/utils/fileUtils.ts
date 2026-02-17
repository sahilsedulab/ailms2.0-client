// File utility functions for handling study materials and assignments

/**
 * Get the full URL for a file stored on the server
 * Handles both development and production environments
 * 
 * Vite automatically sets import.meta.env.MODE to:
 * - 'development' when running `npm run dev`
 * - 'production' when running `npm run build`
 */
export const getFileUrl = (filePath: string): string => {
  if (!filePath) return '';
  
  // If it's already a full URL (like YouTube), return as is
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
    return filePath;
  }
  
  // Vite automatically sets MODE based on the command:
  // - 'npm run dev' → MODE = 'development'
  // - 'npm run build' → MODE = 'production'
  const isProduction = import.meta.env.MODE === 'production' || import.meta.env.PROD;
  
  // Get the correct API URL based on environment
  const baseUrl = isProduction
    ? (import.meta.env.VITE_PROD_API_URL || import.meta.env.VITE_API_URL)
    : import.meta.env.VITE_API_URL;
  
  // Remove /api suffix if present to get server root URL
  const serverUrl = baseUrl?.replace(/\/api\/?$/, '') || 'http://localhost:3000';
  
  // Ensure filePath starts with uploads/ for proper static file serving
  const normalizedPath = filePath.startsWith('uploads/') ? filePath : `uploads/${filePath}`;
  
  return `${serverUrl}/${normalizedPath}`;
};

/**
 * Check if a file exists by making a HEAD request
 */
export const checkFileExists = async (fileUrl: string): Promise<boolean> => {
  try {
    const response = await fetch(fileUrl, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    console.error('Error checking file existence:', error);
    return false;
  }
};

/**
 * Get file extension from filename or URL
 */
export const getFileExtension = (filename: string): string => {
  return filename.split('.').pop()?.toLowerCase() || '';
};

/**
 * Get file type category based on extension
 */
export const getFileType = (filename: string): 'pdf' | 'image' | 'document' | 'video' | 'unknown' => {
  const extension = getFileExtension(filename);
  
  if (['pdf'].includes(extension)) return 'pdf';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension)) return 'image';
  if (['doc', 'docx', 'txt', 'ppt', 'pptx', 'xls', 'xlsx'].includes(extension)) return 'document';
  if (['mp4', 'mpeg', 'mov', 'avi', 'webm'].includes(extension)) return 'video';
  
  return 'unknown';
};

/**
 * Check if file can be viewed in browser
 */
export const canViewInBrowser = (filename: string): boolean => {
  const fileType = getFileType(filename);
  return ['pdf', 'image', 'video'].includes(fileType);
};

/**
 * Format file size in human readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Download a file with proper filename
 */
export const downloadFile = async (fileUrl: string, filename: string): Promise<void> => {
  try {
    // Check if file exists first
    const exists = await checkFileExists(fileUrl);
    if (!exists) {
      throw new Error('File not found on server');
    }
    
    // Fetch the file as blob to ensure proper download
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error('Failed to fetch file');
    }
    
    const blob = await response.blob();
    
    // Create download link with blob URL
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up blob URL
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Download error:', error);
    throw error;
  }
};

/**
 * View a file in a new tab/window
 */
export const viewFile = async (fileUrl: string): Promise<void> => {
  try {
    // Check if file exists first
    const exists = await checkFileExists(fileUrl);
    if (!exists) {
      throw new Error('File not found on server');
    }
    
    // Open in new tab
    window.open(fileUrl, '_blank');
  } catch (error) {
    console.error('View error:', error);
    throw error;
  }
};

/**
 * Get appropriate icon for file type
 */
export const getFileIcon = (filename: string): string => {
  const fileType = getFileType(filename);
  
  switch (fileType) {
    case 'pdf': return '📄';
    case 'image': return '🖼️';
    case 'document': return '📝';
    case 'video': return '🎥';
    default: return '📎';
  }
};

/**
 * Validate file before upload
 */
export const validateFile = (file: File, maxSizeMB: number = 50): { valid: boolean; error?: string } => {
  // Check file size
  if (file.size > maxSizeMB * 1024 * 1024) {
    return {
      valid: false,
      error: `File size must be less than ${maxSizeMB}MB`
    };
  }
  
  // Check file type
  const allowedTypes = [
    'application/pdf',
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];
  
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Invalid file type. Allowed: PDF, Images, Word documents, Text files, PowerPoint, Excel'
    };
  }
  
  return { valid: true };
};