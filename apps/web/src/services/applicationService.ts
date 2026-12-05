import { AxiosResponse } from 'axios';
import axios from '../axios';
import { Gender, Status, Talent } from '../enums/enums';
import { IAuditionPost } from './auditionPostService';
import { IUser } from './userService';

// interface IAuditionPostId {
//   _id: string;
//   author: IUser;
// }

export interface IApplication {
  _id: string;
  auditionPostId: IAuditionPost;
  applicantId: IUser;
  applicationLetter: string;
  applicationStatus: Status;
  statusHistory?: {
    status: Status;
    changedAt: string;
    changedBy?: Pick<IUser, '_id' | 'fullName' | 'role'>;
  }[];
  createdAt?: string;
}
export interface ICreateApplicationParams {
  auditionPostId: string;
  applicationLetter: string;
}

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
