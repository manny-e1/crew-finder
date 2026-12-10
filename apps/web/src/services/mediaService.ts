import type { MediaAssetDto, SelfTapeIdsDto, UserMediaDto } from '@crew-finder/contracts';
import axios from '../axios';

export const VIDEO_TYPES = ['mp4', 'webm', 'mov'];
export const AUDIO_TYPES = ['mp3', 'm4a', 'wav', 'ogg'];
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

export type UploadProgress = (percent: number) => void;

const upload = async (
  method: 'post' | 'put',
  url: string,
  file: File,
  title: string | undefined,
  onProgress?: UploadProgress
): Promise<MediaAssetDto> => {
  const form = new FormData();
  if (title) form.append('title', title);
  form.append('file', file);
  const res = await axios.request({
    method,
    url,
    data: form,
    onUploadProgress: (event) => {
      if (event.total && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    },
  });
  return res.data;
};

export const getUserMedia = async (userId: string): Promise<UserMediaDto> => {
  const res = await axios.get(`/media/users/${userId}`);
  return res.data;
};

export const uploadReel = (
  file: File,
  title?: string,
  onProgress?: UploadProgress
) => upload('post', '/media/reels', file, title, onProgress);

export const uploadVoiceSample = (
  file: File,
  title?: string,
  onProgress?: UploadProgress
) => upload('post', '/media/voice-samples', file, title, onProgress);

export const deleteMedia = async (id: string): Promise<void> => {
  await axios.delete(`/media/${id}`);
};

export const getSelfTape = async (
  applicationId: string
): Promise<MediaAssetDto | null> => {
  try {
    const res = await axios.get(`/media/applications/${applicationId}/self-tape`);
    return res.data;
  } catch (error: any) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
};

export const getSelfTapeIds = async (auditionPostId: string): Promise<string[]> => {
  const res = await axios.get<SelfTapeIdsDto>(
    `/media/auditions/${auditionPostId}/self-tapes`
  );
  return res.data.applicationIds;
};

export const uploadSelfTape = (
  applicationId: string,
  file: File,
  onProgress?: UploadProgress
) =>
  upload(
    'put',
    `/media/applications/${applicationId}/self-tape`,
    file,
    undefined,
    onProgress
  );

export const deleteSelfTape = async (applicationId: string): Promise<void> => {
  await axios.delete(`/media/applications/${applicationId}/self-tape`);
};

export const validateMediaFile = (
  file: File,
  kind: 'video' | 'audio'
): string | null => {
  const types = kind === 'video' ? VIDEO_TYPES : AUDIO_TYPES;
  const max = kind === 'video' ? MAX_VIDEO_BYTES : MAX_AUDIO_BYTES;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!types.includes(extension)) {
    return `Allowed formats: ${types.join(', ')}`;
  }
  if (file.size > max) {
    return `File must be ${max / 1024 / 1024} MB or smaller`;
  }
  return null;
};

export const mediaErrorMessage = (error: any): string =>
  typeof error?.response?.data?.message === 'string'
    ? error.response.data.message
    : 'Upload failed. Please try again.';
