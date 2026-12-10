import type {
  PublicAuditionPostDto,
  PublicTalentDto,
} from '@crew-finder/contracts';
import axios from '../axios';

export const getPublicAuditionPost = async (
  id: string
): Promise<PublicAuditionPostDto> => {
  const res = await axios.get(`/public/auditionposts/${id}`);
  return res.data;
};

export const getPublicTalent = async (id: string): Promise<PublicTalentDto> => {
  const res = await axios.get(`/public/talents/${id}`);
  return res.data;
};

export const shareUrl = (kind: 'audition' | 'talent', id: string) =>
  `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')}/share/${kind}s/${id}`;
