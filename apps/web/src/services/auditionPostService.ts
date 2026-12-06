import { AxiosResponse } from 'axios';
import type {
  AuditionPostDto,
  CreateAuditionPostRequest,
  UpdateAuditionPostRequest,
} from '@crew-finder/contracts';
import axios from '../axios';

export type IAuditionPost = AuditionPostDto;

export interface IAuditionPostPage {
  items: IAuditionPost[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
}

export type ICreateAuditionPostParams = CreateAuditionPostRequest;

export const getAuditionPosts = async (
  query?: string
): Promise<IAuditionPostPage> => {
  let res: AxiosResponse;
  const queryString = query?.startsWith('?') ? query.slice(1) : query ?? '';
  const params = new URLSearchParams(queryString);
  if (params.has('search')) {
    res = await axios.get(`/auditionPosts/search?${params.toString()}`);
  } else {
    res = await axios.get(`/auditionPosts${query ?? ''}`);
  }
  return res.data;
};

export const getPersonalizedAuditionPosts = async (): Promise<
  IAuditionPost[]
> => {
  let res = await axios.get('/auditionPosts/personalized');

  return res.data;
};

export const getAuditionPostById = async (
  id: string
): Promise<IAuditionPost> => {
  // return new Promise<IAuditionPost>((resolve) =>
  //   setTimeout(resolve, 1000)
  // ).then(async () => {
  //   let res = await axios.get(`/auditionPosts/${id}`);
  //   return res.data;
  // });
  let res = await axios.get(`/auditionPosts/${id}`);
  return res.data;
};

export const createAuditionPost = async (
  auditionPost: Required<ICreateAuditionPostParams>
): Promise<IAuditionPost> => {
  let res: AxiosResponse = await axios.post('/auditionPosts', auditionPost);
  return res.data;
};

export const deleteAuditionPost = async (id: string): Promise<any> => {
  let res: AxiosResponse = await axios.delete(`/auditionPosts/${id}`);
  return res.data;
};

export const updateAuditionPost = async (
  params: UpdateAuditionPostRequest,
  id: string
): Promise<any> => {
  let res: AxiosResponse = await axios.put(`/auditionPosts/${id}`, params);
  return res.data;
};
