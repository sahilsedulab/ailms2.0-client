import { apiRequest } from './config';

export interface StudentNote {
  id: string;
  studentId: string;
  originalFilename: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  extractedText: string | null;
  subject: string | null;
  isProcessed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

/**
 * Upload a note file
 */
export const uploadNote = async (
  file: File,
  subject?: string
): Promise<ApiResponse<StudentNote>> => {
  const formData = new FormData();
  formData.append('studentNote', file);
  if (subject) {
    formData.append('subject', subject);
  }

  return apiRequest<ApiResponse<StudentNote>>('/self-study/upload', {
    method: 'POST',
    body: formData,
  });
};

/**
 * Process OCR on a note
 */
export const processOcr = async (
  noteId: string
): Promise<ApiResponse<{ extractedText: string }>> => {
  return apiRequest<ApiResponse<{ extractedText: string }>>(
    `/self-study/${noteId}/process-ocr`,
    {
      method: 'POST',
    }
  );
};

/**
 * Get all notes for current student
 */
export const getMyNotes = async (): Promise<ApiResponse<StudentNote[]>> => {
  return apiRequest<ApiResponse<StudentNote[]>>('/self-study/my-notes', {
    method: 'GET',
  });
};

/**
 * Get a single note by ID
 */
export const getNoteById = async (
  noteId: string
): Promise<ApiResponse<StudentNote>> => {
  return apiRequest<ApiResponse<StudentNote>>(`/self-study/${noteId}`, {
    method: 'GET',
  });
};

/**
 * Update extracted text
 */
export const updateExtractedText = async (
  noteId: string,
  extractedText: string
): Promise<ApiResponse<StudentNote>> => {
  return apiRequest<ApiResponse<StudentNote>>(`/self-study/${noteId}/text`, {
    method: 'PUT',
    body: JSON.stringify({ extractedText }),
  });
};

/**
 * Delete a note
 */
export const deleteNote = async (
  noteId: string
): Promise<ApiResponse<void>> => {
  return apiRequest<ApiResponse<void>>(`/self-study/${noteId}`, {
    method: 'DELETE',
  });
};

/**
 * Get the URL for viewing the original file
 * Note: For images, this can be used directly in <img> src
 * For PDFs opened in new tab, use the fetch method below
 */
export const getFileUrl = (noteId: string): string => {
  return `${import.meta.env.VITE_API_URL}/api/self-study/${noteId}/file`;
};

/**
 * Fetch and open file in new tab with authentication
 * Use this for PDFs to handle authentication properly
 */
export const openFileInNewTab = async (noteId: string): Promise<void> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(getFileUrl(noteId), {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch file');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    
    // Clean up the URL after a delay
    setTimeout(() => URL.revokeObjectURL(url), 100);
  } catch (error) {
    console.error('Error opening file:', error);
    throw error;
  }
};

/**
 * Download extracted text as file
 */
export const downloadExtractedText = (
  text: string,
  filename: string,
  format: 'txt' | 'pdf' = 'txt'
): void => {
  if (format === 'txt') {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  // PDF generation would require a library like jsPDF
  // For now, we'll just do TXT
};
