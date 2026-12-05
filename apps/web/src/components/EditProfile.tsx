import { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { RegionDropdown } from 'react-country-region-selector';
import { useAtom } from 'jotai';
import { editButtonVisibilityAtom } from '../atoms/changeElementVIsibilityAtoms';
import { IUser, updateUser } from '../services/userService';

function EditProfile({
  user,
  onSave,
}: {
  user: IUser;
  onSave: (updatedUser: IUser & { token?: string }) => void;
}) {
  const [fullName, setFullName] = useState(user.fullName || '');
  const [bio, setBio] = useState(user.bio || '');
  const [region, setRegion] = useState(user.address?.region || '');
  const [_, setEditButtonVisibility] = useAtom(editButtonVisibilityAtom);
  const { mutate, isLoading, error } = useMutation<
    IUser & { token?: string },
    AxiosError<{ message?: string }>,
    { fullName: string; bio: string; address: { country: string; region: string } }
  >(updateUser, {
    onSuccess: (updatedUser) => {
      onSave(updatedUser);
      setEditButtonVisibility({ display: 'hidden' });
    },
  });

  const submitHandler = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutate({
      fullName: fullName.trim(),
      bio: bio.trim(),
      address: {
        country: user.address?.country || 'ET',
        region: region.trim(),
      },
    });
  };

  return (
    <div className="absolute inset-x-6 bg-white md:inset-x-10 lg:inset-x-1/3">
      <div className="flex justify-between border-b p-5">
        <h2>Edit profile</h2>
        <button
          className="cursor-pointer text-xl"
          onClick={() => setEditButtonVisibility({ display: 'hidden' })}
          type="button"
        >
          Close
        </button>
      </div>
      <form className="space-y-4 p-5" onSubmit={submitHandler}>
        <div>
          <label className="block font-medium text-gray-700" htmlFor="fullName">
            Full name
          </label>
          <input
            className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            id="fullName"
            maxLength={100}
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </div>
        <div>
          <label className="block font-medium text-gray-700" htmlFor="bio">
            Bio
          </label>
          <textarea
            className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            id="bio"
            maxLength={1000}
            rows={4}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
        </div>
        <div>
          <label className="mb-2 block font-medium text-gray-700" htmlFor="region">
            Region
          </label>
          <RegionDropdown
            countryValueType="short"
            country={user.address?.country || 'ET'}
            value={region}
            onChange={(value) => setRegion(value)}
          />
        </div>
        {error && (
          <p className="text-sm text-red-600">
            {error.response?.data?.message || error.message}
          </p>
        )}
        <div className="flex justify-end border-t pt-3">
          <button
            className="rounded-full bg-indigo-500 py-2 px-5 text-white disabled:opacity-50"
            disabled={isLoading}
            type="submit"
          >
            {isLoading ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditProfile;
