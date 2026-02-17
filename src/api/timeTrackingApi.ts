import { apiRequest } from './config';

export interface TimeSpentData {
  id?: string;
  feature: string;
  trackedDate?: string;
  timeSpent: number;
  timeSpentFormatted: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TimeSpentSummary {
  feature: string;
  totalTimeSpent: number;
  activeDays: number;
  avgTimePerDay: number;
  lastActiveDate: string;
  totalTimeSpentFormatted: string;
}

export interface TimeTrackingResponse {
  message: string;
  data: TimeSpentData[] | TimeSpentSummary[];
  count: number;
  period: string;
  type: string;
}

export const timeTrackingApi = {
  // Get all features time spent (daily only)
  getAllTimeSpent: async (): Promise<TimeTrackingResponse> => {
    return apiRequest<TimeTrackingResponse>(`/time-track/all`);
  },

  // Get all features time spent for a specific student (daily only) - for parents
  getStudentTimeSpent: async (studentId: string): Promise<TimeTrackingResponse> => {
    return apiRequest<TimeTrackingResponse>(`/time-track/student/${studentId}/all`);
  },

  // Get single feature time spent (daily only)
  getSingleFeatureTimeSpent: async (feature: string): Promise<TimeTrackingResponse> => {
    const params = new URLSearchParams();
    params.append('feature', feature);
    
    return apiRequest<TimeTrackingResponse>(`/time-track/single?${params.toString()}`);
  },

  // Get time spent summary (daily only)
  getTimeSpentSummary: async (): Promise<TimeTrackingResponse> => {
    return apiRequest<TimeTrackingResponse>(`/time-track/summary`);
  },
};