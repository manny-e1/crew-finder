import { FormEvent, ReactElement, useState } from 'react';
import { AxiosError } from 'axios';
import Header from '../components/Header';
import type { UseMutationResult } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { useMutation } from '@tanstack/react-query';
import { ISignInParams, signInUser } from '../services/authService';
import { CurrentUser, currentUserAtom } from '../atoms/localStorageAtoms';
import { useLocation, useNavigate } from 'react-router-dom';

function safeReturnPath(from: unknown) {
  return typeof from === 'string' && /^\/(?![/\\])/.test(from) ? from : '/';
}

function Login(): ReactElement {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [_, setCurrentUser] = useAtom(currentUserAtom);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    isPending,
    error,
    mutate,
  }: UseMutationResult<CurrentUser, Error, ISignInParams> = useMutation<
    CurrentUser,
    Error,
    ISignInParams
  >({ mutationFn: signInUser, onSuccess: (data) => {
      localStorage.setItem('currentUser', JSON.stringify(data));
      setCurrentUser(data);
      navigate(safeReturnPath(location.state?.from), { replace: true });
    } });

  const submitHandler = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutate({ email, password });
  };
  return (
    <>
      <Header />
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-lg bg-white py-8 px-6 shadow sm:px-10">
          <form className="mb-0 space-y-6" onSubmit={submitHandler} noValidate>
            {location.state?.message && (
              <p className="text-green-700">{location.state.message}</p>
            )}
            <div>
              <label
                htmlFor="email"
                className=" text-sm font-medium text-gray-700"
              >
                Email Address
              </label>
              <div className="mt-1">
                <input
                  type="email"
                  name="email"
                  id="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg  border-gray-300 shadow-sm
                  focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="text-sm font-medium text-gray-700"
              >
                Password
              </label>
              <div className="mt-1">
                <input
                  type="password"
                  name="password"
                  id="password"
                  autoComplete="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg  border-gray-300 shadow-sm
                focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <button
                className="flex w-full justify-center rounded-md border 
              border-transparent bg-indigo-600 py-2 px-4 text-sm 
              font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none
              focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 
              disabled:opacity-50"
                type="submit"
                disabled={isPending}
              >
                {isPending ? 'Loading...' : 'Sign in'}
              </button>
            </div>
            {error && (
              <p className="text-red-500">
                {(error as AxiosError<{ message?: string }>).response?.data?.message ?? 'Sign in failed'}
              </p>
            )}
          </form>
        </div>
      </div>
    </>
  );
}

export default Login;
