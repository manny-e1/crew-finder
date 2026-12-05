import axios from '../axios';
import { IUser } from './userService';

export interface IReport {
  _id: string;
  reporter: IUser;
  reportedUser: IUser & { isActive?: boolean };
  reason: string;
  decision: 'pending' | 'dismissed' | 'actioned';
  action: 'none' | 'deactivate';
  adminNote?: string;
  reviewedBy?: Pick<IUser, '_id' | 'fullName' | 'role'>;
  reviewedAt?: string;
  createdAt: string;
}

export const reportUser = async (data: {
  reportedUser: string;
  reason: string;
}): Promise<any> => {
  const res = await axios.post('/reports', data);
  return res.data;
};

export const getReports = async (): Promise<IReport[]> => {
  const res = await axios.get('/reports');
  return res.data;
};

export const getReportById = async (reportId: string): Promise<IReport> => {
  const res = await axios.get(`/reports/${reportId}`);
  return res.data;
};

export const removeReport = async (reportId: string): Promise<IReport> => {
  const res = await axios.delete(`/reports/${reportId}`);
  return res.data;
};

export const reviewReport = async (data: {
  reportId: string;
  decision: 'dismissed' | 'actioned';
  action: 'none' | 'deactivate';
  adminNote: string;
}): Promise<IReport> => {
  const res = await axios.put(`/reports/${data.reportId}/review`, {
    decision: data.decision,
    action: data.action,
    adminNote: data.adminNote,
  });
  return res.data;
};
