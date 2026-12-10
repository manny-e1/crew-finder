import { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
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
    <div className="absolute inset-x-6 bg-white md:inset-x-10 lg:inset-x-1/3">
      <div className="flex justify-between border-b p-5">
        <h2>Update profile photo</h2>
        <button
          className="cursor-pointer text-xl"
          onClick={() => setImageUploadVisibility({ display: 'hidden' })}
          type="button"
        >
          Close
        </button>
      </div>
      <form onSubmit={submitHandler}>
        <div className="flex h-80 flex-col items-center justify-center space-y-5 border-b">
          {preview || avatar ? (
            <img
              alt="Profile preview"
              className="h-40 w-40 rounded-full border-2 border-blue-500 object-cover"
              src={preview || avatar}
            />
          ) : (
            <div className="flex h-40 w-40 items-center justify-center rounded-full border-2 border-blue-500 text-4xl text-gray-400">
              ?
            </div>
          )}
          <input accept="image/jpeg,image/png" type="file" onChange={imageHandler} />
        </div>
        {(fileError || error) && (
          <p className="px-5 pt-3 text-sm text-red-600">
            {fileError || error?.response?.data?.message || error?.message}
          </p>
        )}
        <div className="flex justify-end border-b py-3 px-5">
          <button
            className="rounded-full bg-indigo-500 py-2 px-5 text-white disabled:opacity-50"
            disabled={!file || isPending}
            type="submit"
          >
            {isPending ? 'Saving...' : 'Save photo'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ImageUpload;
