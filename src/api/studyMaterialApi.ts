import { apiRequest } from './config';
import { videoApi } from './videoApi';
import { getMyFacultySubjects, getSubjectsByDepartment } from './organizationApi';

export interface Subject {
  id: string;
  name: string;
  code: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  description?: string;
  type: 'syllabus' | 'assignment' | 'pyq' | 'note' | 'video';
  fileUrl: string;
  videoId?: string; // YouTube video ID for video materials
  isActive: number;
  subjectId: string;
  subjectName?: string;
  // New academic context fields
  departmentId: string;
  year?: number;
  semester?: string;
  division?: string[]; // Array of divisions (A, B, C, D)
  uploadedById: string;
  uploadedByRole: string;
  createdAt: string;
  // Assignment-specific fields
  dueDate?: string;
  totalMarks?: number;
  acceptingSubmissions?: number;
  uploadedBy?: {
    id: string;
    fullname: string;
    lastName: string;
    email: string;
  };
}

export interface UploadStudyMaterialRequest {
  title: string;
  description?: string;
  type: 'syllabus' | 'assignment' | 'pyq' | 'note' | 'video';
  subjectId: string;
  fileUrl?: string;
  videoId?: string; // YouTube video ID for video materials
  // New academic context fields
  year?: number;
  semester?: string;
  division?: string[]; // Array of divisions (A, B, C, D)
  // Assignment-specific fields
  dueDate?: string;
  totalMarks?: number;
  acceptingSubmissions?: number;
}

export interface GetStudyMaterialsParams {
  subjectId?: string;
  type?: 'syllabus' | 'assignment' | 'pyq' | 'note' | 'video';
  // New filtering options
  departmentId?: string;
  year?: number;
  semester?: string;
  division?: string;
}

export interface StudyMaterialResponse {
  message: string;
  count?: number;
  data: StudyMaterial | StudyMaterial[];
}

class StudyMaterialApi {
  // Upload study material with file
  async uploadMaterialWithFile(file: File, data: Omit<UploadStudyMaterialRequest, 'fileUrl'>): Promise<StudyMaterialResponse> {
    const formData = new FormData();
    formData.append('studyMaterial', file);
    formData.append('title', data.title);
    formData.append('type', data.type);
    formData.append('subjectId', data.subjectId);
    
    if (data.description) {
      formData.append('description', data.description);
    }
    if (data.videoId) {
      formData.append('videoId', data.videoId);
    }
    
    // New academic context fields
    if (data.year !== undefined) {
      formData.append('year', data.year.toString());
    }
    if (data.semester) {
      formData.append('semester', data.semester);
    }
    if (data.division && data.division.length > 0) {
      formData.append('division', JSON.stringify(data.division));
    }
    
    // Assignment-specific fields
    if (data.type === 'assignment') {
      if (data.dueDate) {
        formData.append('dueDate', data.dueDate);
      }
      if (data.totalMarks !== undefined) {
        formData.append('totalMarks', data.totalMarks.toString());
      }
      if (data.acceptingSubmissions !== undefined) {
        formData.append('acceptingSubmissions', data.acceptingSubmissions.toString());
      }
    }

    return await apiRequest('/study-materials/upload', {
      method: 'POST',
      body: formData,
    });
  }

  // Upload study material (legacy method for backward compatibility)
  async uploadMaterial(data: UploadStudyMaterialRequest): Promise<StudyMaterialResponse> {
    return await apiRequest('/study-materials/upload', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Get study materials with optional filters
  async getMaterials(params: GetStudyMaterialsParams): Promise<StudyMaterialResponse> {
    const queryParams = new URLSearchParams();
    
    // Add all possible filter parameters
    if (params.subjectId) {
      queryParams.append('subjectId', params.subjectId);
    }
    if (params.departmentId) {
      queryParams.append('departmentId', params.departmentId);
    }
    if (params.type) {
      queryParams.append('type', params.type);
    }
    if (params.year !== undefined) {
      queryParams.append('year', params.year.toString());
    }
    if (params.semester) {
      queryParams.append('semester', params.semester);
    }
    if (params.division) {
      queryParams.append('division', params.division);
    }
    
    return await apiRequest(`/study-materials?${queryParams.toString()}`);
  }

  // Delete study material
  async deleteMaterial(id: string): Promise<{ message: string }> {
    return await apiRequest(`/study-materials/${id}`, {
      method: 'DELETE',
    });
  }

  // Update study material
  async updateMaterial(
    id: string, 
    data: { 
      title?: string; 
      description?: string; 
      isActive?: number;
      // Assignment-specific fields
      dueDate?: string;
      totalMarks?: number;
      acceptingSubmissions?: number;
    }
  ): Promise<StudyMaterialResponse> {
    return await apiRequest(`/study-materials/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Reactivate study material
  async reactivateMaterial(id: string): Promise<{ message: string }> {
    return await apiRequest(`/study-materials/${id}/reactivate`, {
      method: 'POST',
    });
  }

  // Toggle assignment submissions (open/close)
  async toggleAssignmentSubmissions(id: string, acceptingSubmissions?: boolean): Promise<StudyMaterialResponse> {
    const body: any = {};
    if (acceptingSubmissions !== undefined) {
      body.acceptingSubmissions = acceptingSubmissions ? 1 : 0;
    }
    
    return await apiRequest(`/study-materials/${id}/toggle-submissions`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // Upload file to server (for file handling)
  async uploadFile(file: File): Promise<{ fileUrl: string }> {
    // IMPORTANT: This is a demo implementation
    // The backend doesn't have a dedicated study materials file upload endpoint
    // Files are not actually uploaded to the server
    
    console.warn('⚠️ File upload is simulated - actual file is not uploaded to server');
    console.log('File details:', {
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      type: file.type
    });
    
    // Generate a realistic file path that follows backend conventions
    const timestamp = Date.now();
    const randomSuffix = Math.round(Math.random() * 1E9);
    const fileExtension = file.name.split('.').pop();
    const sanitizedName = file.name.split('.')[0].replace(/[^a-zA-Z0-9_-]/g, '-');
    const fileName = `${sanitizedName}-${timestamp}-${randomSuffix}.${fileExtension}`;
    const fileUrl = `uploads/study-materials/${fileName}`;
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return { fileUrl };
  }

  // Upload video as study material
  async uploadVideoMaterial(
    file: File, 
    data: { 
      title: string; 
      description?: string; 
      tags?: string; 
      subjectId: string;
      year?: number;
      semester?: string;
      divisions?: string;
    }
  ): Promise<StudyMaterialResponse> {
    try {
      // First upload video to YouTube
      const videoResponse = await videoApi.uploadVideo(file, {
        title: data.title,
        description: data.description,
        // tags: data.tags, // Removed as tags doesn't exist in VideoUploadRequest
        division: 'A',
        semester: '1',
        year: '1', // Added required year field
        departmentId: '',
        universityId: ''
      });

      // Then create study material record with video info
      const materialData: UploadStudyMaterialRequest = {
        title: data.title,
        description: data.description,
        type: 'video',
        subjectId: data.subjectId,
        fileUrl: videoResponse.data?.youtubeUrl,
        videoId: videoResponse.data?.id,
        year: data.year,
        semester: data.semester
      };

      return await this.uploadMaterial(materialData);
    } catch (error) {
      console.error('Error uploading video material:', error);
      throw error;
    }
  }

  // Get video details for study material
  async getVideoDetails(videoId: string) {
    return await videoApi.getVideoDetails(videoId);
  }
}

export const studyMaterialApi = new StudyMaterialApi();

// Get subjects assigned to current faculty from faculty_subjects table
export const getFacultyAssignedSubjects = async (): Promise<any[]> => {
  try {
    // Use the new API that gets subjects from faculty_subjects table
    const subjects = await getMyFacultySubjects();
    
    return subjects.map((subject: any) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code,
      universityId: subject.universityId || '',
      collegeId: subject.collegeId || '',
      departmentId: subject.departmentId || '',
      isActive: subject.isActive || true
    }));
    
  } catch (error) {
    console.error('Error fetching faculty assigned subjects:', error);
    return [];
  }
};

// Get subjects assigned to current user (works for both Faculty and HOD)
export const getMyAssignedSubjects = async (): Promise<any[]> => {
  try {
    const userRole = localStorage.getItem('user_role');
    
    if (userRole === 'faculty' || userRole === 'hod') {
      // Both Faculty and HOD get subjects from faculty_subjects table
      const subjects = await getMyFacultySubjects();
      
      return subjects.map((subject: any) => ({
        id: subject.id,
        name: subject.name,
        code: subject.code,
        universityId: subject.universityId || '',
        collegeId: subject.collegeId || '',
        departmentId: subject.departmentId || '',
        isActive: subject.isActive || true
      }));
    }
    
    return [];
  } catch (error) {
    console.error('Error fetching assigned subjects:', error);
    return [];
  }
};

// Get subjects for HOD's department
export const getHODDepartmentSubjects = async (): Promise<any[]> => {
  try {
    // Get user's department ID from localStorage
    const userDepartmentId = localStorage.getItem('department_id');
    
    if (!userDepartmentId) {
      console.error('No department ID found for HOD');
      return [];
    }
    
    // Use the getSubjectsByDepartment API
    const subjectsData = await getSubjectsByDepartment(userDepartmentId);
    
    return subjectsData.subjects.map((subject: any) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code,
      universityId: subject.universityId || '',
      collegeId: subject.collegeId || '',
      departmentId: subject.departmentId || '',
      isActive: subject.isActive || true
    }));
    
  } catch (error) {
    console.error('Error fetching HOD department subjects:', error);
    return [];
  }
};