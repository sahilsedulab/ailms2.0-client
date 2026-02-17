import { apiRequest } from './config';

export interface AIConfiguration {
  id: number;
  primaryProvider: 'GEMINI' | 'OLLAMA';
  geminiModels: string[];
  ollamaModels: string[];
  updatedAt: string;
}

export interface UpdateAIConfigRequest {
  primaryProvider: 'GEMINI' | 'OLLAMA';
  geminiModels?: string[];
  ollamaModels?: string[];
}

export interface TestAIConfigRequest {
  prompt: string;
}

export interface TestAIConfigResponse {
  success: boolean;
  message: string;
  data: {
    response: string;
    tokensUsed?: number;
    durationMs: number;
  };
}

/**
 * Get current AI configuration
 */
export const getAIConfiguration = async (): Promise<AIConfiguration> => {
  const response = await apiRequest<{ success: boolean; data: AIConfiguration }>('/admin/ai-config', {
    method: 'GET',
  });
  return response.data;
};

/**
 * Update AI configuration
 */
export const updateAIConfiguration = async (config: UpdateAIConfigRequest): Promise<AIConfiguration> => {
  const response = await apiRequest<{ success: boolean; data: AIConfiguration }>('/admin/ai-config', {
    method: 'POST',
    body: JSON.stringify(config),
  });
  return response.data;
};

/**
 * Test AI configuration with a sample prompt
 */
export const testAIConfiguration = async (request: TestAIConfigRequest): Promise<TestAIConfigResponse> => {
  return await apiRequest<TestAIConfigResponse>('/admin/ai-config/test', {
    method: 'POST',
    body: JSON.stringify(request),
  });
};
