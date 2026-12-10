import type {
  CreateVerificationRequest,
  ReviewVerificationRequest,
  SuccessResponse,
  VerificationRequestDto,
  VerificationRequestStatus,
} from '@crew-finder/contracts';
import axios from '../axios';

export const requestVerification = async (
  data: CreateVerificationRequest
): Promise<VerificationRequestDto> => {
  const res = await axios.post('/verifications', data);
  return res.data;
};

export const getMyVerificationRequest = async (): Promise<VerificationRequestDto | null> => {
  const res = await axios.get('/verifications/mine');
  return res.data;
};

export const getVerificationRequests = async (
  status?: VerificationRequestStatus
): Promise<VerificationRequestDto[]> => {
  const res = await axios.get('/verifications', { params: status ? { status } : {} });
  return res.data;
};

export const reviewVerificationRequest = async (
  data: { requestId: string } & ReviewVerificationRequest
): Promise<VerificationRequestDto> => {
  const { requestId, ...body } = data;
  const res = await axios.put(`/verifications/${requestId}/review`, body);
  return res.data;
};

export const revokeBadge = async (userId: string): Promise<SuccessResponse> => {
  const res = await axios.delete(`/verifications/users/${userId}/badge`);
  return res.data;
};
