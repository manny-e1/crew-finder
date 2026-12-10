import { AxiosResponse } from 'axios';
import type {
  ApplicationDto,
  CreateApplicationRequest,
  MoveApplicationRequest,
  UpdateApplicationRequest,
} from '@crew-finder/contracts';
import axios from '../axios';

export type IApplication = ApplicationDto;
export type ICreateApplicationParams = CreateApplicationRequest;

export const getApplicationsForAuditionPosts = async (
  auditionPostId: string
): Promise<IApplication[]> => {
  const res = await axios.get(`/applications/audition/${auditionPostId}`);
  return res.data;
};
export const getApplicationById = async (
  applicationId: string
): Promise<IApplication> => {
  const res = await axios.get(`/applications/${applicationId}`);
  return res.data;
};

export const getAllApplications = async (): Promise<IApplication[]> => {
  const res = await axios.get(`/applications`);
  return res.data;
};

export const createApplication = async (
  data: ICreateApplicationParams
): Promise<IApplication> => {
  const res = await axios.post('/applications', data);
  return res.data;
};

export const updateApplication = async (
  data: { id: string } & UpdateApplicationRequest
): Promise<any> => {
  const res = await axios.put(`/applications/${data.id}`, {
    applicationLetter: data.applicationLetter,
    applicationStatus: data.applicationStatus,
  });
  return res.data;
};

export const deleteApplication = async (id: string): Promise<any> => {
  const res = await axios.delete(`/applications/${id}`);
  return res.data;
};

export const moveApplication = async (
  data: { id: string } & MoveApplicationRequest
): Promise<IApplication> => {
  const res = await axios.patch(`/applications/${data.id}/status`, {
    status: data.status,
    note: data.note,
  });
  return res.data;
};
