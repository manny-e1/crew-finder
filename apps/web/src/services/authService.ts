import type {
  SignInRequest,
  SignInResponse,
  SignUpRequest,
} from '@crew-finder/contracts';
import axios from '../axios';

export type ISignInParams = SignInRequest;
export type ISignUpParams = SignUpRequest;

export const signInUser = async (
  signInData: ISignInParams
): Promise<SignInResponse> => {
  const res = await axios.post('/users/login', signInData);
  return res.data;
};

export const signUpUser = async (signUpData: ISignUpParams): Promise<any> => {
  const res = await axios.post('/users', signUpData);
  return res.data;
};

export const confirmEmail = async (token: string): Promise<void> => {
  await axios.put(`/users/confirm-email/${token}`);
};

export const resetPassword = async (
  token: string,
  password: string
): Promise<void> => {
  await axios.put(`/users/passwordreset/${token}`, { password });
};
