// API Configuration
// Vite automatically sets import.meta.env.MODE based on the command:
// - 'npm run dev' → MODE = 'development', loads .env and .env.development
// - 'npm run build' → MODE = 'production', loads .env and .env.production
const getApiUrl = () => {
  const isProduction = import.meta.env.MODE === 'production' || import.meta.env.PROD;
  
  if (isProduction) {
    // In production, use VITE_PROD_API_URL from .env.production
    return import.meta.env.VITE_PROD_API_URL || import.meta.env.VITE_API_URL;
  }
  
  // In development, use VITE_API_URL from .env
  return import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

// Get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// Generic API request function
export const apiRequest = async <T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = getAuthToken();
  
  // Check if this is a FormData request (file upload)
  const isFormData = options.body instanceof FormData;
  
  const config: RequestInit = {
    method: 'GET',
    headers: {
      // Only set Content-Type for non-FormData requests
      ...(!isFormData && { 'Content-Type': 'application/json' }),
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${API_BASE_URL}/api${endpoint}`, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error: any = new Error(errorData.message || `HTTP error! status: ${response.status}`);
    error.status = response.status;
    error.data = errorData;
    throw error;
  }

  return response.json();
};

export { API_BASE_URL, getAuthToken };