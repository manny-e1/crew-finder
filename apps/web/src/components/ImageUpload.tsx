import { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
import { PhotoIcon, UserIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { imageUploadVisibilityAtom } from '../atoms/changeElementVIsibilityAtoms';
import { IUser, updateUser } from '../services/userService';

function ImageUpload({
  avatar,
  onSave,
}: {
  avatar?: string;
  onSave: (updatedUser: IUser & { token?: string }) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [_, setImageUploadVisibility] = useAtom(imageUploadVisibilityAtom);
  const { mutate, isPending, error } = useMutation<
    IUser & { token?: string },
    AxiosError<{ message?: string }>,
    FormData
  >({ mutationFn: updateUser, onSuccess: (updatedUser) => {
      onSave(updatedUser);
      setImageUploadVisibility({ display: 'hidden' });
    } });

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const imageHandler = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;
    if (
      !['image/jpeg', 'image/png'].includes(selectedFile.type) ||
      selectedFile.size > 5 * 1024 * 1024
    ) {
      setFile(null);
      setPreview(null);
      event.target.value = '';
      setFileError('Choose a JPG or PNG image up to 5 MB.');
      return;
    }
    setFile(selectedFile);
    setFileError(null);
    setPreview(URL.createObjectURL(selectedFile));
  };

  const submitHandler = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    mutate(formData);
  };

  return (
    <div className="card w-full max-w-md overflow-hidden">
      <div className="flex items-center justify-between border-b border-line-soft px-5 py-4 md:px-6">
        <h2 className="section-title">Update profile photo</h2>
        <button
          aria-label="Close"
          className="btn-ghost h-9 w-9 p-0"
          onClick={() => setImageUploadVisibility({ display: 'hidden' })}
          type="button"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>
      <form onSubmit={submitHandler}>
        <div className="flex flex-col items-center justify-center gap-5 px-5 py-8">
          {preview || avatar ? (
            <img
              alt="Profile preview"
              className="h-40 w-40 rounded-full border-4 border-brand-100 object-cover"
              src={preview || avatar}
            />
          ) : (
            <div className="avatar h-40 w-40 border-4 border-brand-100">
              <UserIcon className="h-16 w-16 text-brand-500" />
            </div>
          )}
          <label className="btn-secondary btn-sm cursor-pointer">
            <PhotoIcon className="h-4 w-4" />
            {file ? 'Choose another photo' : 'Choose a photo'}
            <input accept="image/jpeg,image/png" className="sr-only" type="file" onChange={imageHandler} />
          </label>
          <p className="field-hint mt-0">JPG or PNG, up to 5 MB.</p>
        </div>
        {(fileError || error) && (
          <p className="field-error px-5 pb-3 text-center">
            {fileError || error?.response?.data?.message || error?.message}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-line-soft px-5 py-4">
          <button
            className="btn-ghost"
            onClick={() => setImageUploadVisibility({ display: 'hidden' })}
            type="button"
          >
            Cancel
          </button>
          <button className="btn-primary" disabled={!file || isPending} type="submit">
            {isPending ? 'Saving…' : 'Save photo'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ImageUpload;
