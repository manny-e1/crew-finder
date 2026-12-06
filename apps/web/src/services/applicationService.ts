import { AxiosResponse } from 'axios';
import type {
  ApplicationDto,
  CreateApplicationRequest,
} from '@crew-finder/contracts';
import axios from '../axios';
import { Status } from '../enums/enums';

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

export const createApplication = async (data: {}): Promise<any> => {
  const res = await axios.post('/applications', data);
  return res.data;
};

export const updateApplication = async (data: {
  id: string;
  applicationStatus: Status;
}): Promise<any> => {
  const res = await axios.put(`/applications/${data.id}`, {
    applicationStatus: data.applicationStatus,
  });
  return res.data;
};

export const deleteApplication = async (id: string): Promise<any> => {
  const res = await axios.delete(`/applications/${id}`);
  return res.data;
};
