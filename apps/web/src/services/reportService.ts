import type {
  ReportDto,
  ReportRecordDto,
  ReportUserRequest,
  ReviewReportRequest,
  SuccessResponse,
} from '@crew-finder/contracts';
import axios from '../axios';

export type IReport = ReportDto;

export const reportUser = async (
  data: ReportUserRequest
): Promise<SuccessResponse> => {
  const res = await axios.post('/reports', data);
  return res.data;
};

export const getReports = async (): Promise<IReport[]> => {
  const res = await axios.get('/reports');
  return res.data;
};

export const getReportById = async (reportId: string): Promise<ReportRecordDto> => {
  const res = await axios.get(`/reports/${reportId}`);
  return res.data;
};

export const removeReport = async (reportId: string): Promise<SuccessResponse> => {
  const res = await axios.delete(`/reports/${reportId}`);
  return res.data;
};

export const reviewReport = async (data: {
  reportId: string;
} & ReviewReportRequest): Promise<ReportRecordDto> => {
  const res = await axios.put(`/reports/${data.reportId}/review`, {
    decision: data.decision,
    action: data.action,
    adminNote: data.adminNote,
  });
  return res.data;
};
