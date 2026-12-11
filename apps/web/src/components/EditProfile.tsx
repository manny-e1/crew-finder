import { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { ChangeEvent, FormEvent, useState } from 'react';
import { RegionDropdown } from 'react-country-region-selector';
import { XMarkIcon } from '@heroicons/react/24/outline';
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
    <div className="card flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line-soft px-5 py-4 md:px-6">
        <div>
          <h2 className="section-title">Edit profile</h2>
          <p className="text-sm text-ink-soft">Update how you appear to directors and crews.</p>
        </div>
        <button
          aria-label="Close"
          className="btn-ghost h-9 w-9 p-0"
          onClick={() => setEditButtonVisibility({ display: 'hidden' })}
          type="button"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>
      <div className="overflow-y-auto">
        <form className="space-y-5 px-5 py-5 md:px-6" onSubmit={submitHandler}>
          <div>
            <label className="field-label" htmlFor="fullName">
              Full name
            </label>
            <input
              className="input"
              id="fullName"
              maxLength={100}
              minLength={3}
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="bio">
              Bio
            </label>
            <textarea
              className="input"
              id="bio"
              maxLength={1000}
              rows={4}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="region">
              Region
            </label>
            <RegionDropdown
              className="input"
              countryValueType={(user.address?.country || 'ET').length === 2 ? 'short' : 'full'}
              country={user.address?.country || 'ET'}
              id="region"
              value={region}
              onChange={(value) => setRegion(value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="profileLinks">
              Portfolio links
            </label>
            <textarea
              className="input"
              id="profileLinks"
              maxLength={2000}
              placeholder="One https:// link per line"
              rows={3}
              value={links}
              onChange={(event) => setLinks(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="showcaseVids">
              Video links
            </label>
            <textarea
              className="input"
              id="showcaseVids"
              maxLength={2000}
              placeholder="One https:// link per line"
              rows={3}
              value={showcaseVids}
              onChange={(event) => setShowcaseVids(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="certifications">
              Certifications
            </label>
            <textarea
              className="input"
              id="certifications"
              maxLength={2000}
              placeholder="One certification per line"
              rows={3}
              value={certifications}
              onChange={(event) => setCertifications(event.target.value)}
            />
          </div>
          {error && (
            <p className="field-error">
              {(error as import('axios').AxiosError<any>).response?.data?.message || error.message}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
            <button
              className="btn-ghost"
              onClick={() => setEditButtonVisibility({ display: 'hidden' })}
              type="button"
            >
              Cancel
            </button>
            <button className="btn-primary" disabled={isPending} type="submit">
              {isPending ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
        <form className="space-y-4 border-t border-line-soft bg-canvas/60 px-5 py-5 md:px-6" onSubmit={submitPhotos}>
          <div>
            <label className="field-label" htmlFor="showcasePhotos">
              Showcase photos
            </label>
            <p className="text-sm text-ink-soft">Selecting photos replaces the current showcase gallery.</p>
            <input
              accept="image/jpeg,image/png"
              className="mt-3 block w-full text-sm text-ink-soft file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-line file:bg-white file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink hover:file:bg-canvas"
              id="showcasePhotos"
              multiple
              onChange={handlePhotosChange}
              type="file"
            />
            {showcasePhotos.length > 0 && (
              <p className="field-hint">{showcasePhotos.length} photos selected</p>
            )}
            {(photoError || photoUploadError) && (
              <p className="field-error">
                {photoError || photoUploadError?.response?.data?.message || photoUploadError?.message}
              </p>
            )}
          </div>
          <div className="flex justify-end">
            <button
              className="btn-secondary"
              disabled={!showcasePhotos.length || isSavingPhotos}
              type="submit"
            >
              {isSavingPhotos ? 'Uploading…' : 'Replace showcase photos'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditProfile;
