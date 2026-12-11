import { differenceInYears } from 'date-fns';
import { useMemo, useState } from 'react';
import UsersList from '../components/UsersList';
import { useLocation } from 'react-router-dom';
import { getUsers, IUser } from '../services/userService';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import Loader from '../components/Loader';

function UserSearchPage() {
  const location = useLocation();
  const search = new URLSearchParams(location.search).get('search') ?? '';

  const [min, setMin] = useState(0);
  const [max, setMax] = useState(80);
  const [region, setRegion] = useState('');
  const [sex, setSex] = useState('');

  const {
    isPending,
    data: users,
    error,
  } = useQuery({
    queryKey: ['searchUsers', search],
    queryFn: () => getUsers(search)
  });

  const filteredUsers = useMemo(
    () =>
      users?.filter(
        (user: IUser) => {
          const age = user.birthdate
            ? differenceInYears(new Date(), new Date(user.birthdate))
            : undefined;
          return (
            age !== undefined &&
            age >= min &&
            age <= max &&
            user.address?.region?.toLowerCase().includes(region.toLowerCase()) &&
            user.gender?.toLowerCase().includes(sex.toLowerCase())
          );
        }
      ),
    [users, min, max, region, sex]
  );

  const renderResults = () => {
    if (isPending) return <Loader />;
    if (error)
      return (
        <p className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {(error as import('axios').AxiosError<any>).response?.data.message || error.message}
        </p>
      );
    if (!filteredUsers?.length)
      return (
        <div className="empty">
          <p className="font-medium text-ink">No talent profiles match these filters</p>
          <p className="mt-1">Try a wider age range or clear the region and gender.</p>
        </div>
      );
    return (
      <div className="space-y-4">
        {filteredUsers.map((user: IUser) => (
          <UsersList key={user._id} user={user} />
        ))}
      </div>
    );
  };

  return (
    <div className="page">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <h1 className="page-title">Talent search</h1>
          <p className="page-subtitle">
            {search ? (
              <>
                Results for <span className="font-medium text-ink">“{search}”</span>
                {filteredUsers && ` · ${filteredUsers.length} found`}
              </>
            ) : (
              'Find actors and crew for your next production.'
            )}
          </p>
        </div>
        <div className="card-pad mb-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="minAge">
              Age
            </label>
            <div className="flex items-center gap-2">
              <input
                id="minAge"
                aria-label="Minimum age"
                className="input"
                type="number"
                placeholder="Min"
                value={min}
                onChange={(e) => setMin(+e.target.value)}
              />
              <span className="text-ink-muted">–</span>
              <input
                aria-label="Maximum age"
                className="input"
                type="number"
                placeholder="Max"
                value={max}
                onChange={(e) =>
                  setMax(e.target.value === '' ? 80 : +e.target.value)
                }
              />
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="userRegion">
              Region
            </label>
            <input
              id="userRegion"
              className="input"
              type="text"
              placeholder="e.g. Addis Ababa"
              onChange={(e) => setRegion(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="userGender">
              Gender
            </label>
            <input
              id="userGender"
              className="input"
              type="text"
              placeholder="e.g. Female"
              onChange={(e) => setSex(e.target.value)}
            />
          </div>
        </div>
        {renderResults()}
      </div>
    </div>
  );
}

export default UserSearchPage;
