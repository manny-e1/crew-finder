import type {
  CreateConversationRequest,
  CreatedConversationDto,
  ConversationDto,
  MessageDto,
  MessagePageDto,
  SendMessageRequest,
} from '@crew-finder/contracts';
import axios from '../axios';

export type IConversation = ConversationDto;
export type IMessage = MessageDto;
export type IMessagePage = MessagePageDto;

export type ICreatedConversation = CreatedConversationDto;

export const getConversations = async (): Promise<IConversation[]> => {
  const response = await axios.get('/conversations');
  return response.data;
};

export const createConversation = async (
  data: CreateConversationRequest
): Promise<ICreatedConversation> => {
  const response = await axios.post('/conversations', data);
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

export const sendMessage = async (message: SendMessageRequest): Promise<IMessage> => {
  const response = await axios.post('/messages', message);
  return response.data;
};
