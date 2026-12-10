import axios from '../axios';
import { IUser } from './userService';

export interface IConversation {
  _id: string;
  senderId: IUser;
  receiverId: IUser;
  unreadCount: number;
}

export interface IMessage {
  _id: string;
  conversationId: string;
  senderId: IUser;
  text: string;
  createdAt: string;
  readAt?: string | null;
}

export interface IMessagePage {
  items: IMessage[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
}

export interface ICreatedConversation {
  _id: string;
}

export const getConversations = async (): Promise<IConversation[]> => {
  const response = await axios.get('/conversations');
  return response.data;
};

export const createConversation = async (receiverId: string): Promise<ICreatedConversation> => {
  const response = await axios.post('/conversations', { receiverId });
  return response.data;
};

export const getMessages = async (
  conversationId: string,
  page: number
): Promise<IMessagePage> => {
  const response = await axios.get(`/messages/${conversationId}`, {
    params: { page, limit: 30 },
  });
  return response.data;
};

export const sendMessage = async (message: {
  conversationId: string;
  text: string;
}): Promise<IMessage> => {
  const response = await axios.post('/messages', message);
  return response.data;
};
