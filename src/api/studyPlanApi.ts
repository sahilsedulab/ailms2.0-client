import { apiRequest } from './config';

export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  hoursPerWeek: number;
}

export interface DailySchedule {
  day: string;
  totalStudyHours?: number;
  sessions?: {
    time: string;
    subject: string;
    activity: string;
    duration: string;
  }[];
  subjects?: {
    subjectName: string;
    subjectCode: string;
    timeSlot: string;
    topics: string[];
    duration: number;
  }[];
}

export interface WeeklyGoal {
  week: number;
  startDate?: string;
  endDate?: string;
  goals?: string[];
  subjects?: {
    subjectName: string;
    subjectCode: string;
    topics: string[];
    hoursAllocated: number;
    completed: boolean;
  }[];
}

export interface StudyTips {
  general?: string[];
  subjectSpecific?: {
    subjectName: string;
    tips: string[];
  }[];
}

export interface ExamPreparationStrategy {
  timeline?: string;
  focusAreas?: string[];
  revisionSchedule?: string[];
}

export interface StudyPlan {
  id: string;
  userId: string;
  departmentId: string;
  departmentName: string;
  year: number;
  semester: number;
  planName: string;
  description: string;
  difficulty: 'easy' | 'moderate' | 'intensive';
  startDate: string;
  endDate: string;
  totalWeeks: number;
  subjects: Subject[];
  dailySchedule: DailySchedule[];
  weeklyGoals: WeeklyGoal[];
  studyTips: string[] | StudyTips;
  examPreparationStrategy: string | ExamPreparationStrategy;
  status: 'active' | 'completed' | 'archived';
  generatedBy: 'ollama' | 'gemini' | 'template';
  aiModel: string;
  generationTimeMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateStudyPlanRequest {
  startDate: string;
  endDate: string;
  difficulty: 'easy' | 'moderate' | 'intensive';
  studyHoursPerDay: number;
}

export interface GenerateStudyPlanResponse {
  success: boolean;
  message: string;
  studyPlan: StudyPlan;
}

export interface GetStudyPlansResponse {
  success: boolean;
  studyPlans: StudyPlan[];
}

export const studyPlanApi = {
  // Generate a new study plan
  generateStudyPlan: async (data: GenerateStudyPlanRequest): Promise<GenerateStudyPlanResponse> => {
    return apiRequest('/study-plans/generate', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Get all study plans for the current user
  getStudyPlans: async (): Promise<GetStudyPlansResponse> => {
    return apiRequest('/study-plans');
  },

  // Get active study plan
  getActiveStudyPlan: async (): Promise<{ success: boolean; studyPlan: StudyPlan | null }> => {
    return apiRequest('/study-plans/active');
  },

  // Get a specific study plan by ID
  getStudyPlanById: async (id: string): Promise<{ success: boolean; studyPlan: StudyPlan }> => {
    return apiRequest(`/study-plans/${id}`);
  },

  // Archive a study plan
  archiveStudyPlan: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiRequest(`/study-plans/${id}/archive`, {
      method: 'PATCH'
    });
  },

  // Delete a study plan
  deleteStudyPlan: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiRequest(`/study-plans/${id}`, {
      method: 'DELETE'
    });
  }
};
