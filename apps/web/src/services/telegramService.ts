import type {
  TelegramLinkTokenDto,
  TelegramStatusDto,
} from '@crew-finder/contracts';
import axios from '../axios';

export const getTelegramStatus = async (): Promise<TelegramStatusDto> => {
  const res = await axios.get('/telegram/status');
  return res.data;
};

export const createTelegramLinkToken = async (): Promise<TelegramLinkTokenDto> => {
  const res = await axios.post('/telegram/link-token');
  return res.data;
};

export const unlinkTelegram = async (): Promise<void> => {
  await axios.delete('/telegram/link');
};
