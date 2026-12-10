import { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { ChangeEvent, FormEvent, useState } from 'react';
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
  const [links, setLinks] = useState(user.links?.join('\n') || '');
  const [showcaseVids, setShowcaseVids] = useState(user.showcaseVids?.join('\n') || '');
  const [certifications, setCertifications] = useState(user.certifications?.join('\n') || '');
  const [showcasePhotos, setShowcasePhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [_, setEditButtonVisibility] = useAtom(editButtonVisibilityAtom);
  const { mutate, isPending, error } = useMutation<
    IUser & { token?: string },
    AxiosError<{ message?: string }>,
    { fullName: string; bio: string; links: string[]; showcaseVids: string[]; certifications: string[]; address: { country: string; region: string } }
  >({ mutationFn: updateUser, onSuccess: (updatedUser) => {
      onSave(updatedUser);
      setEditButtonVisibility({ display: 'hidden' });
    } });
  const { mutate: savePhotos, isPending: isSavingPhotos, error: photoUploadError } = useMutation<
    IUser & { token?: string },
    AxiosError<{ message?: string }>,
    FormData
  >({ mutationFn: updateUser, onSuccess: onSave });

  const handlePhotosChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files || []);
    if (
      selected.length > 10 ||
      selected.some(
        (file) => !['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024
      )
    ) {
      setShowcasePhotos([]);
      setPhotoError('Choose up to 10 JPG or PNG images, each up to 5 MB.');
      event.target.value = '';
      return;
    }
    setShowcasePhotos(selected);
    setPhotoError('');
  };

  const submitPhotos = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!showcasePhotos.length) return;
    const formData = new FormData();
    showcasePhotos.forEach((file) => formData.append('showcasePics', file));
    savePhotos(formData);
  };

  const linesToList = (value: string) =>
    value.split('\n').map((line) => line.trim()).filter(Boolean);

  const submitHandler = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutate({
      fullName: fullName.trim(),
      bio: bio.trim(),
      links: linesToList(links),
      showcaseVids: linesToList(showcaseVids),
      certifications: linesToList(certifications),
      address: {
        country: user.address?.country || 'ET',
        region: region.trim(),
      },
    });
  };

  return (
    <div className="absolute inset-x-6 max-h-[90vh] overflow-y-auto bg-white md:inset-x-10 lg:inset-x-1/3">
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
            minLength={3}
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
            countryValueType={(user.address?.country || 'ET').length === 2 ? 'short' : 'full'}
            country={user.address?.country || 'ET'}
            value={region}
            onChange={(value) => setRegion(value)}
          />
        </div>
        <div>
          <label className="block font-medium text-gray-700" htmlFor="profileLinks">
            Portfolio links
          </label>
          <textarea
            className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            id="profileLinks"
            maxLength={2000}
            placeholder="One https:// link per line"
            rows={3}
            value={links}
            onChange={(event) => setLinks(event.target.value)}
          />
        </div>
        <div>
          <label className="block font-medium text-gray-700" htmlFor="showcaseVids">
            Video links
          </label>
          <textarea
            className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            id="showcaseVids"
            maxLength={2000}
            placeholder="One https:// link per line"
            rows={3}
            value={showcaseVids}
            onChange={(event) => setShowcaseVids(event.target.value)}
          />
        </div>
        <div>
          <label className="block font-medium text-gray-700" htmlFor="certifications">
            Certifications
          </label>
          <textarea
            className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            id="certifications"
            maxLength={2000}
            placeholder="One certification per line"
            rows={3}
            value={certifications}
            onChange={(event) => setCertifications(event.target.value)}
          />
        </div>
        {error && (
          <p className="text-sm text-red-600">
            {(error as import('axios').AxiosError<any>).response?.data?.message || error.message}
          </p>
        )}
        <div className="flex justify-end border-t pt-3">
          <button
            className="rounded-full bg-indigo-500 py-2 px-5 text-white disabled:opacity-50"
            disabled={isPending}
            type="submit"
          >
            {isPending ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
      <form className="space-y-3 border-t p-5" onSubmit={submitPhotos}>
        <div>
          <label className="block font-medium text-gray-700" htmlFor="showcasePhotos">
            Showcase photos
          </label>
          <p className="text-sm text-gray-500">Selecting photos replaces the current showcase gallery.</p>
          <input
            accept="image/jpeg,image/png"
            className="mt-2 block w-full text-sm"
            id="showcasePhotos"
            multiple
            onChange={handlePhotosChange}
            type="file"
          />
          {showcasePhotos.length > 0 && (
            <p className="mt-1 text-sm text-gray-600">{showcasePhotos.length} photos selected</p>
          )}
          {(photoError || photoUploadError) && (
            <p className="mt-2 text-sm text-red-600">
              {photoError || photoUploadError?.response?.data?.message || photoUploadError?.message}
            </p>
          )}
        </div>
        <div className="flex justify-end">
          <button
            className="rounded-full border border-indigo-500 px-5 py-2 text-indigo-700 disabled:opacity-50"
            disabled={!showcasePhotos.length || isSavingPhotos}
            type="submit"
          >
            {isSavingPhotos ? 'Uploading…' : 'Replace showcase photos'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditProfile;
