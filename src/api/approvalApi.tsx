/// <reference types="vite/client" />
import { getAccessToken } from './authApi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface PendingUser {
  id: string;
  email: string;
  fullname: string;
  mobileNumber: string;
  role: string;
  universityId?: string;
  collegeId?: string;
  departmentId?: string;
  year?: string;
  subjectId?: string;
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Get pending approvals - Updated with pagination support
export const getPendingApprovals = async (
  page?: number,
  limit?: number,
  search?: string
): Promise<ApiResponse<PendingUser[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    // Build URL with query parameters
    let url = `${API_BASE_URL}/api/auth/approvals/pending`;
    const queryParams: string[] = [];
    
    if (page) {
      queryParams.push(`page=${page}`);
    }
    if (limit) {
      queryParams.push(`limit=${limit}`);
    }
    if (search && search.trim()) {
      queryParams.push(`search=${encodeURIComponent(search.trim())}`);
    }
    
    if (queryParams.length > 0) {
      url += '?' + queryParams.join('&');
    }
    
    console.log('=== PAGINATION DEBUG ===');
    console.log('Page:', page);
    console.log('Limit:', limit);
    console.log('Search:', search);
    console.log('Final URL:', url);
    console.log('=======================');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-cache',
    });

    const data = await response.json();
    
    console.log('Response data:', data);

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch pending approvals',
      };
    }

    return {
      success: true,
      data: data.pendingApprovals || [],
      message: `Found ${data.count || 0} pending approvals`,
      pagination: data.pagination,
    };
  } catch (error) {
    console.error('Get pending approvals error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Approve a user
export const approveUser = async (userId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/approvals/approve/${userId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to approve user',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'User approved successfully',
    };
  } catch (error) {
    console.error('Approve user error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Reject a user
export const rejectUser = async (userId: string, reason?: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/approvals/reject/${userId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: reason || 'No reason provided' }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to reject user',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'User rejected successfully',
    };
  } catch (error) {
    console.error('Reject user error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};
