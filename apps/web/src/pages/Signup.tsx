import { useState } from 'react';
import { CountryDropdown, RegionDropdown } from 'react-country-region-selector';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { ISignUpParams, signUpUser } from '../services/authService';
import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { Gender, Role, Talent } from '../enums/enums';
import Header from '../components/Header';

type signupErrorResponse = {
  fullName?: string;
  username?: string;
  email?: string;
  password?: string;
  birthdate?: string;
  address?: string;
  phoneNumber?: string;
  role?: string;
  talent?: string;
  gender?: string;
};

function Signup() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [birthdate, setBirthdate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [phoneNumber, setPhoneNumber] = useState<any>();
  const [gender, setGender] = useState<Gender>();
  const [role, setRole] = useState<Role>();
  const [talent, setTalent] = useState<Talent>();

  const {
    isPending,
    error,
    mutate,
  }: UseMutationResult<
    any,
    AxiosError<{ message: signupErrorResponse | string }, any>,
    ISignUpParams
  > = useMutation<
    any,
    AxiosError<{ message: signupErrorResponse | string }, any>,
    ISignUpParams
  >({ mutationFn: signUpUser, onSuccess: (_) => {
      navigate('/login');
    } });

  const submitHandler = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (role !== undefined && talent !== undefined && gender !== undefined) {
      const user = {
        fullName,
        username,
        email,
        password,
        birthdate,
        address: {
          country,
          region,
        },
        phoneNumber: phoneNumber?.toString(),
        role,
        talent,
        gender,
      };
      mutate(user);
    }
  };

  const fieldErrors = error?.response?.data?.message as signupErrorResponse | undefined;
  const fieldError = (key: keyof signupErrorResponse) =>
    typeof fieldErrors === 'object' && fieldErrors?.[key] ? (
      <p className="field-error">{fieldErrors[key]}</p>
    ) : null;

  return (
    <>
      <Header />
      <main className="flex justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-2xl">
          <div className="mb-6 text-center">
            <h1 className="page-title">Create your account</h1>
            <p className="page-subtitle">Join Crew Finder to post auditions or get discovered.</p>
          </div>
          <div className="card-pad sm:p-8">
            <form action="" className="space-y-8">
              <section>
                <h2 className="section-title">Account</h2>
                <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label htmlFor="fullName" className="field-label">
                      Full name
                    </label>
                    <input
                      className="input"
                      type="text"
                      name="fullName"
                      id="fullName"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                    {fieldError('fullName')}
                  </div>

                  <div>
                    <label htmlFor="username" className="field-label">
                      Username
                    </label>
                    <input
                      type="text"
                      name="username"
                      id="username"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="input"
                    />
                    {fieldError('username')}
                  </div>

                  <div>
                    <label htmlFor="email" className="field-label">
                      Email address
                    </label>
                    <input
                      type="email"
                      name="email"
                      id="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input"
                    />
                    {fieldError('email')}
                  </div>

                  <div>
                    <label htmlFor="password" className="field-label">
                      Password
                    </label>
                    <input
                      type="password"
                      name="password"
                      id="password"
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input"
                    />
                    {fieldError('password')}
                  </div>
                </div>
              </section>

              <section className="border-t border-line-soft pt-8">
                <h2 className="section-title">About you</h2>
                <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label htmlFor="birthdate" className="field-label">
                      Birth date
                    </label>
                    <input
                      type="date"
                      name="birthdate"
                      id="birthdate"
                      autoComplete="bday"
                      required
                      value={birthdate}
                      onChange={(e) => setBirthdate(e.target.value)}
                      className="input"
                    />
                    {fieldError('birthdate')}
                  </div>

                  <div>
                    <label htmlFor="gender" className="field-label">
                      Gender
                    </label>
                    <select
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="input"
                      id="gender"
                    >
                      <option value="">Select gender</option>
                      {Object.values(Gender)?.map((gender) => (
                        <option key={gender} value={gender}>
                          {gender}
                        </option>
                      ))}
                    </select>
                    {fieldError('gender')}
                  </div>

                  <div>
                    <label className="field-label" htmlFor="country">
                      Country
                    </label>
                    <CountryDropdown
                      id="country"
                      valueType="short"
                      whitelist={['ET']}
                      className="input"
                      value={country}
                      disabled={false}
                      onChange={(val) => setCountry(val)}
                    />
                  </div>

                  <div>
                    <label className="field-label" htmlFor="region">
                      Region
                    </label>
                    <RegionDropdown
                      id="region"
                      disableWhenEmpty={false}
                      countryValueType="short"
                      className="input"
                      country={country}
                      value={region}
                      onChange={(val) => setRegion(val)}
                    />
                  </div>
                  {fieldError('address') && <div className="md:col-span-2 -mt-4">{fieldError('address')}</div>}

                  <div className="md:col-span-2">
                    <label htmlFor="phone" className="field-label">
                      Phone number
                    </label>
                    <PhoneInput
                      placeholder="Enter phone number"
                      country={country}
                      countries={['ET']}
                      name="phoneNumber"
                      className="flex items-center gap-3"
                      numberInputProps={{ className: 'input' }}
                      id="phone"
                      value={phoneNumber}
                      onChange={(value) => setPhoneNumber(value)}
                    />
                    {fieldError('phoneNumber')}
                  </div>
                </div>
              </section>

              <section className="border-t border-line-soft pt-8">
                <h2 className="section-title">How you'll use Crew Finder</h2>
                <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="role">
                      Role
                    </label>
                    <select
                      onChange={(e) => setRole(e.target.value as Role)}
                      className="input"
                      id="role"
                    >
                      <option value="">Select role</option>
                      {Object.values(Role)
                        .filter((role) => role !== Role.admin)
                        ?.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                    </select>
                    {fieldError('role')}
                  </div>

                  <div>
                    <label className="field-label" htmlFor="talent">
                      Talent
                    </label>
                    {role === Role.applicant ? (
                      <select
                        onChange={(e) => setTalent(e.target.value as Talent)}
                        className="input"
                        id="talent"
                      >
                        {Object.values(Talent)
                          .filter(
                            (talent) =>
                              talent !== Talent.PRODUCER &&
                              talent !== Talent.DIRECTOR
                          )
                          ?.map((talent) => (
                            <option key={talent} value={talent}>
                              {talent}
                            </option>
                          ))}
                      </select>
                    ) : role === Role.proDirector ? (
                      <select
                        onChange={(e) => setTalent(e.target.value as Talent)}
                        className="input"
                        id="talent"
                      >
                        {Object.values(Talent)
                          .filter(
                            (talent) =>
                              talent === Talent.PRODUCER ||
                              talent === Talent.DIRECTOR
                          )
                          ?.map((talent) => (
                            <option key={talent} value={talent}>
                              {talent}
                            </option>
                          ))}
                      </select>
                    ) : (
                      <select className="input disabled:bg-canvas disabled:text-ink-muted" id="talent" disabled>
                        <option value="">Choose a role first</option>
                      </select>
                    )}
                    {fieldError('talent')}
                  </div>
                </div>
              </section>

              <button type="submit" className="btn-primary w-full" disabled={isPending} onClick={submitHandler}>
                {isPending ? 'Creating account…' : 'Sign up'}
              </button>
            </form>
          </div>
          <p className="mt-6 text-center text-sm text-ink-soft">
            Already have an account?{' '}
            <Link className="link" to="/login">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}

export default Signup;
