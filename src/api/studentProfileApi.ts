import { apiRequest } from './config.js';

export interface StudentProfile {
  id: string;
  userId: string;
  username?: string;
  user?: {
    id: string;
    fullname: string;
    email: string;
  };
  bio?: string;
  profilePicture?: string;
  coverPhoto?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  enrollmentNumber?: string;
  batch?: string;
  section?: string;
  interests?: string[];
  skills?: string[];
  socialLinks?: {
    linkedin?: string;
    github?: string;
    twitter?: string;
    instagram?: string;
    facebook?: string;
  };
  isProfilePublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStudentProfileData {
  username?: string;
  bio?: string;
  profilePicture?: string;
  coverPhoto?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  enrollmentNumber?: string;
  batch?: string;
  section?: string;
  interests?: string[];
  skills?: string[];
  socialLinks?: {
    linkedin?: string;
    github?: string;
    twitter?: string;
    instagram?: string;
    facebook?: string;
  };
  isProfilePublic?: boolean;
}

export interface UpdateStudentProfileData extends Partial<CreateStudentProfileData> {}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Create student profile
export const createStudentProfile = async (profileData: CreateStudentProfileData): Promise<ApiResponse<{ profile: StudentProfile }>> => {
  try {
    const result = await apiRequest<{ message: string; profile: StudentProfile }>('/student-profiles', {
      method: 'POST',
      body: JSON.stringify(profileData),
    });
    return {
      success: true,
      data: result,
      message: result.message || 'Profile created successfully',
    };
  } catch (error) {
    console.error('Create student profile error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create profile',
    };
  }
};

// Get my student profile
export const getMyStudentProfile = async (): Promise<ApiResponse<{ profile: StudentProfile }>> => {
  try {
    const result = await apiRequest<{ profile: StudentProfile }>('/student-profiles/me');
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get student profile error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch profile',
    };
  }
};

// Update my student profile
export const updateMyStudentProfile = async (profileData: UpdateStudentProfileData): Promise<ApiResponse<{ profile: StudentProfile }>> => {
  try {
    const result = await apiRequest<{ message: string; profile: StudentProfile }>('/student-profiles/me', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
    return {
      success: true,
      data: result,
      message: result.message || 'Profile updated successfully',
    };
  } catch (error) {
    console.error('Update student profile error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update profile',
    };
  }
};

// Delete my student profile
export const deleteMyStudentProfile = async (): Promise<ApiResponse> => {
  try {
    const result = await apiRequest<{ message: string }>('/student-profiles/me', {
      method: 'DELETE',
    });
    return {
      success: true,
      message: result.message || 'Profile deleted successfully',
    };
  } catch (error) {
    console.error('Delete student profile error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete profile',
    };
  }
};

// Get all public student profiles
export const getAllPublicStudentProfiles = async (): Promise<ApiResponse<{ count: number; profiles: StudentProfile[] }>> => {
  try {
    const result = await apiRequest<{ count: number; profiles: StudentProfile[] }>('/student-profiles');
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get public profiles error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch profiles',
    };
  }
};

// Get student profile by ID
export const getStudentProfileById = async (profileId: string): Promise<ApiResponse<{ profile: StudentProfile }>> => {
  try {
    const result = await apiRequest<{ profile: StudentProfile }>(`/student-profiles/${profileId}`);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get profile by ID error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch profile',
    };
  }
};