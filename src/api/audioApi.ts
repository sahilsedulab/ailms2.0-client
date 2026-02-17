import { apiRequest } from './config';

export interface AudioFile {
  id: number;
  title: string;
  description: string;
  frequency: number;
  audioPath: string;
  imagePath: string;
  createdAt: string;
  audioUrl: string;
  imageUrl: string;
}

export interface CreateAudioRequest {
  title: string;
  description: string;
  frequency: number;
  coverImage?: File;
  audioFile: File;
}

export interface AudioResponse {
  message: string;
  data: AudioFile[];
  count: number;
}

export interface SingleAudioResponse {
  message: string;
  data: AudioFile;
}

export interface DeleteAudioResponse {
  message: string;
}

export const audioApi = {
  // Upload new audio file
  uploadAudio: async (audioData: CreateAudioRequest): Promise<SingleAudioResponse> => {
    const formData = new FormData();
    formData.append('title', audioData.title);
    formData.append('description', audioData.description);
    formData.append('frequency', audioData.frequency.toString());
    formData.append('audio', audioData.audioFile);

    const response = await apiRequest<SingleAudioResponse>('/audios/upload', {
      method: 'POST',
      body: formData,
    });

    // If cover image is provided, upload it separately
    if (audioData.coverImage && response.data) {
      await audioApi.uploadAudioCover(response.data.id, audioData.coverImage);
      // Fetch updated audio data with cover
      return await audioApi.getAudioById(response.data.id);
    }

    return response;
  },

  // Upload audio cover separately
  uploadAudioCover: async (audioId: number, coverImage: File): Promise<SingleAudioResponse> => {
    const formData = new FormData();
    formData.append('audio-cover', coverImage);
    formData.append('audioId', audioId.toString());

    return apiRequest<SingleAudioResponse>('/audios/upload-cover', {
      method: 'POST',
      body: formData,
    });
  },

  // Get all audio files
  getAllAudios: async (): Promise<AudioResponse> => {
    return apiRequest<AudioResponse>('/audios');
  },

  // Get audio by ID
  getAudioById: async (audioId: number): Promise<SingleAudioResponse> => {
    return apiRequest<SingleAudioResponse>(`/audios/${audioId}`);
  },

  // Delete audio file
  deleteAudio: async (audioId: number): Promise<DeleteAudioResponse> => {
    return apiRequest<DeleteAudioResponse>(`/audios/${audioId}`, {
      method: 'DELETE',
    });
  },
};