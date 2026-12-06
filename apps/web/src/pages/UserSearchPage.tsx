import { differenceInYears } from 'date-fns';
import { useMemo, useState } from 'react';
import UsersList from '../components/UsersList';
import { useLocation } from 'react-router-dom';
import { getUsers, IUser } from '../services/userService';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';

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

  if (isPending)
    return <p className="flex justify-center py-8">Loading talent...</p>;
  if (error)
    return (
      <p className="flex justify-center py-8 text-red-600">
        {(error as import('axios').AxiosError<any>).response?.data.message || error.message}
      </p>
    );

  return (
    <div>
      <div className="mt-5 flex justify-center space-x-5">
        <div className="flex space-x-2">
          <label htmlFor="minAge">Age:</label>
          <input
            id="minAge"
            aria-label="Minimum age"
            className="h-7 w-20"
            type="number"
            placeholder="min"
            value={min}
            onChange={(e) => setMin(+e.target.value)}
          />
          <input
            aria-label="Maximum age"
            className="h-7 w-20"
            type="number"
            placeholder="max"
            value={max}
            onChange={(e) =>
              setMax(e.target.value === '' ? 80 : +e.target.value)
            }
          />
        </div>
        <div className="flex space-x-2">
          <label htmlFor="userRegion">Region:</label>
          <input
            id="userRegion"
            className="h-7 w-24"
            type="text"
            placeholder="region"
            onChange={(e) => setRegion(e.target.value)}
          />
        </div>
        <div className="flex space-x-2">
          <label htmlFor="userGender">Gender:</label>
          <input
            id="userGender"
            className="h-7 w-20"
            type="text"
            placeholder="male"
            onChange={(e) => setSex(e.target.value)}
          />
        </div>
      </div>
      {filteredUsers?.length ? (
        filteredUsers.map((user: IUser) => (
          <UsersList key={user._id} user={user} />
        ))
      ) : (
        <p className="py-8 text-center text-gray-600">
          No talent profiles match these filters.
        </p>
      )}
    </div>
  );
}

export default UserSearchPage;
