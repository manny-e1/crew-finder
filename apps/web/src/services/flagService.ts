import type { FlagStatus, PostFlagDto, ReviewFlagRequest } from '@crew-finder/contracts';
import axios from '../axios';

export const getFlags = async (status?: FlagStatus): Promise<PostFlagDto[]> => {
  const res = await axios.get('/flags', { params: status ? { status } : {} });
  return res.data;
};

export const reviewFlag = async (
  data: { flagId: string } & ReviewFlagRequest
): Promise<PostFlagDto> => {
  const { flagId, ...body } = data;
  const res = await axios.put(`/flags/${flagId}/review`, body);
  return res.data;
};

export const rescanFlags = async (): Promise<{ scanned: number; flagged: number }> => {
  const res = await axios.post('/flags/rescan');
  return res.data;
};
