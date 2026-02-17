import { getAccessToken } from './authApi';
import { API_BASE_URL, apiRequest } from './config';

export interface VideoUploadRequest {
  title: string;
  description?: string;
  division: string;
  semester: string;
  year: string;
  departmentId: string;
  universityId: string;
  courseId?: string;
}

export interface VideoDetails {
  // 🔹 YouTube fields
  youtubeVideoId?: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  youtubeUrl: string;
  privacyStatus: string;
  duration?: string;
  publishedAt?: string;
  // 🔹 Optional YouTube stats (future-safe)
  viewCount?: string;
  likeCount?: string;
  commentCount?: string;
  // 🔹 DB-related fields (updated structure)
  semester?: string;        // "1"
  division?: string[];      // ["A", "B", "C"]
  year?: number;            // 1, 2, 3, 4
  departmentId?: string;
  universityId?: string;
  courseId?: string;        // Course ID (deprecated, use subjectId)
  subjectId?: string;       // Subject ID for subject-based filtering
  // 🔹 Internal / optional
  id?: string;              // fallback id if needed
  uploadStatus?: string;
}


export interface VideoUploadResponse {
  message: string;
  data: {
    id: string;
    title: string;
    description?: string;
    thumbnailUrl?: string;
    youtubeUrl: string;
    privacyStatus: string;
  };
}

export interface YouTubeVideosResponse {
  message: string;
  total: number;
  data: VideoDetails[];
}
export interface VideoMetadataUpdateRequest {
  title?: string;
  description?: string;
}

export interface VideoMetadataUpdateResponse {
  message: string;
  data: {
    id: string;
    title?: string;
    description?: string;
    publishedAt?: string;
  };
}

export interface VideoPrivacyUpdateRequest {
  privacyStatus: 'private' | 'unlisted' | 'public';
}

class VideoApi {
  // Upload video to YouTube
  
 async uploadVideo(
  file: File,
  data: VideoUploadRequest
): Promise<VideoUploadResponse> {

  const token = getAccessToken();

  if (!token) {
    throw new Error('Not authenticated. Please login.');
  }

  const formData = new FormData();
  formData.append('video', file);
  formData.append('title', data.title);
  formData.append('description', data.description || '');
  formData.append('division', data.division);
  formData.append('semester', data.semester);
  formData.append('year', data.year);
  formData.append('departmentId', data.departmentId);
  formData.append('universityId', data.universityId);
  if (data.courseId) {
    formData.append('courseId', data.courseId);
  }

  const response = await fetch(
    `${API_BASE_URL}/api/videos/upload`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`, // ✅ same token source as other APIs
      },
      body: formData,
    }
  );

  const result: VideoUploadResponse = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Video upload failed');
  }

  return result;
}
  // Get video details from YouTube
  async getVideoDetails(videoId: string): Promise<{ message: string; data: VideoDetails }> {
    return await apiRequest(`/videos/get-video-details/${videoId}`);
  }

  // Get all videos from YouTube channel
  async getAllVideos(universityId: string, semester?: string, division?: string, year?: number, courseId?: string): Promise<YouTubeVideosResponse> {
    const queryParams = new URLSearchParams();
    queryParams.append('universityId', universityId);
    
    if (semester) {
      queryParams.append('semester', semester);
    }
    
    if (division) {
      queryParams.append('division', division);
    }

    if (year) {
      queryParams.append('year', year.toString());
    }

    if (courseId) {
      queryParams.append('courseId', courseId);
    }
    
    const url = `/videos/youtube?${queryParams.toString()}`;
    return await apiRequest(url);
  }

  // Update video privacy status
  async updateVideoPrivacy(
    videoId: string, 
    data: VideoPrivacyUpdateRequest
  ): Promise<{ message: string; data: any }> {
    return await apiRequest(`/videos/privacy/${videoId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Delete video from YouTube
  async deleteVideo(videoId: string): Promise<{ message: string; data: { id: string } }> {
    return await apiRequest(`/videos/delete/${videoId}`, {
      method: 'DELETE',
    });
  }

      // Download YouTube video (Student only)

  async  downloadYoutubeVideo(videoId: string) {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated');

  // Fetch the JSON with filePath
  const response = await fetch(`${API_BASE_URL}/api/videos/download/${videoId}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error('Download failed');

  const data = await response.json();
  const fileUrl = `${API_BASE_URL}${data.filePath}`;

  // Fetch the actual file as blob (with token if needed)
  const fileResponse = await fetch(fileUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!fileResponse.ok) throw new Error('File download failed');

  const blob = await fileResponse.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `${videoId}.mp4`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

  // Update video title & description (Admin / HOD)
  async updateVideoMetadata(videoId: string,data: VideoMetadataUpdateRequest): Promise<VideoMetadataUpdateResponse> {
    const token = getAccessToken();

    if (!token) {
      throw new Error('Not authenticated. Please login.');
    }

    const response = await fetch(
      `${API_BASE_URL}/api/videos/update-metadata/${videoId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    const result: VideoMetadataUpdateResponse = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to update video metadata');
    }

    return result;
  }

  // Validate video file before upload
  validateVideoFile(file: File): { isValid: boolean; error?: string } {
    const allowedTypes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    const maxSize = 500 * 1024 * 1024; // 500MB

    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: 'Invalid file type. Only MP4, MPEG, MOV, AVI, and WebM videos are allowed.'
      };
    }

    if (file.size > maxSize) {
      return {
        isValid: false,
        error: 'File size must be less than 500MB.'
      };
    }

    return { isValid: true };
  }

  // Get video file info
  getVideoFileInfo(file: File): { name: string; size: string; type: string; duration?: string } {
    return {
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      type: file.type,
    };
  }
}


export const videoApi = new VideoApi();