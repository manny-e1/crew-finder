import { HeartIcon } from '@heroicons/react/24/solid';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { MouseEvent, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CurrentUser } from '../atoms/localStorageAtoms';
import { Status } from '../enums/enums';
import {
  getApplicationsForAuditionPosts,
  IApplication,
} from '../services/applicationService';
import { IAuditionPost } from '../services/auditionPostService';
import {
  checkFavorite,
  CheckFavorite,
  favoriteAuditionPost,
  FavoriteParams,
} from '../services/favoriteService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';
import CategoryButton from './CategoryButton';
import VerifiedBadge from './trust/VerifiedBadge';
import ShareButton from './sharing/ShareButton';
import PostProject from './projects/PostProject';

function AuditionPost({
  auditionPost,
  currentUser,
}: {
  auditionPost: IAuditionPost;
  currentUser: CurrentUser | null;
}) {
  const navigate = useNavigate();

  const { data: applications } = useQuery({
    queryKey: ['applications', auditionPost._id],
    queryFn: () => getApplicationsForAuditionPosts(auditionPost._id),
    enabled: auditionPost._id !== undefined
  });

  const { data: checkResponse, refetch } = useQuery({
    queryKey: ['favorites', auditionPost._id],
    queryFn: () => checkFavorite(auditionPost._id),
    enabled: auditionPost._id !== undefined
  });

  const { isPending, mutate, error } = useMutation<
    any,
    AxiosError<{ message: string }>,
    FavoriteParams
  >({ mutationFn: favoriteAuditionPost, onSuccess: (_) => {
      refetch();
    } });

  const shortlistedApplicationsCount = useMemo(
    () =>
      applications?.filter(
        (application) => application.applicationStatus === Status.SHORTLISTED
      ).length,
    [applications]
  );
  const bookedApplicationsCount = useMemo(
    () =>
      applications?.filter(
        (application) => application.applicationStatus === Status.BOOKED
      ).length,
    [applications]
  );
  const rejectedApplicationsCount = useMemo(
    () =>
      applications?.filter(
        (application) => application.applicationStatus === Status.REJECTED
      ).length,
    [applications]
  );

  const favoriteHandler = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const favorited = checkResponse?.message === 'Found';
    mutate({ auditionPostId: auditionPost._id, favorited });
  };

  return (
    <div
      className={`${
        currentUser?.id === auditionPost?.author?._id
          ? 'lg:inline-block lg:w-full'
          : 'lg:flex'
      }`}
    >
      <div className="rounded-l-xl border bg-white py-5 lg:w-full">
        <h2 className="border-b p-5 text-xl">{auditionPost.title}</h2>
        <div className="border-b p-5">
          <div className="flex flex-wrap">
            {auditionPost?.talents?.map((talent) => (
              <CategoryButton key={talent} text={talent} />
            ))}
          </div>
          <p className="text-md font-light">
            {auditionPost.createdAt.toString()}
          </p>
        </div>
        <p className="border-b p-5 text-sm font-light sm:text-base">
          {auditionPost.text}
        </p>
        <div className="space-y-2 border-b p-5 text-sm">
          <h2 className="mb-2 text-sm font-medium sm:text-base">
            Preferred Qualifications
          </h2>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Gender:</p>
            <div className="flex space-x-2">
              <p className="text-sm sm:text-base">
                {' '}
                {capitalizeFirstLetter(auditionPost?.gender?.join(',  '))}
              </p>
            </div>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Region:</p>
            <p className="text-sm sm:text-base">{auditionPost?.region}</p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Endorsment count:</p>
            <p className="text-sm sm:text-base">
              {auditionPost?.endorsementCount}
            </p>
          </div>

          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Language:</p>
            <div className="x-space-2 flex">
              <p className="text-sm sm:text-base">
                {capitalizeFirstLetter(auditionPost?.languages?.join(',  '))}
              </p>
            </div>
          </div>

          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Age:</p>
            <p className="text-sm sm:text-base">
              {auditionPost?.ageRange?.min + '-' + auditionPost?.ageRange?.max}
            </p>
          </div>
        </div>
        <div className="space-y-2 border-b p-5 text-sm lg:border-b-0">
          <h2 className="mb-2 text-sm font-medium sm:text-base">
            Activity on this audition
          </h2>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">
              Application Count:
            </p>
            <p className="text-sm sm:text-base">
              {auditionPost.applicationCount}
            </p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Shortlisted:</p>
            <p className="text-sm sm:text-base">{shortlistedApplicationsCount}</p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Booked:</p>
            <p className="text-sm sm:text-base">{bookedApplicationsCount}</p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">
              Rejected Applications:
            </p>
            <p className="text-sm sm:text-base">{rejectedApplicationsCount}</p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">
              Accepting Applications:
            </p>
            <p className="text-sm sm:text-base">
              {auditionPost.isAcceptingApplication ? 'Yes' : 'No'}
            </p>
          </div>
        </div>
        <ShareButton
          kind="audition"
          id={auditionPost._id}
          title={auditionPost.title}
        />
        <PostProject
          auditionPostId={auditionPost._id}
          projectId={auditionPost.project}
          isOwner={currentUser?.id === auditionPost?.author?._id}
        />
        <div className="space-y-2 p-5 text-sm  lg:hidden">
          <h2 className="mb-2 text-sm font-medium sm:text-base">
            About the author
          </h2>
          <div className="flex cursor-pointer justify-between sm:justify-start sm:space-x-2 ">
            <p className="text-sm font-light sm:text-base">Name:</p>
            <span className="flex items-center space-x-1">
              <Link
                to={`/profile/${auditionPost?.author?._id}`}
                className="text-sm text-blue-500 sm:text-base"
              >
                {auditionPost.author?.fullName}
              </Link>
              <VerifiedBadge verification={auditionPost.author?.verification} />
            </span>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">posts' count:</p>
            <p className="text-sm sm:text-base">2</p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Country:</p>
            <p className="text-sm sm:text-base">
              {auditionPost.author?.address?.country}
            </p>
          </div>
          <div className="flex justify-between sm:justify-start sm:space-x-2">
            <p className="text-sm font-light sm:text-base">Region:</p>
            <p className="text-sm sm:text-base">
              {auditionPost.author?.address?.region}
            </p>
          </div>
        </div>
      </div>
      {currentUser?.id !== auditionPost?.author?._id && (
        <div className="rounded-r-xl  border bg-white py-5 px-5">
          <div className="flex w-full justify-around border-b py-3 lg:inline-block lg:space-y-5 lg:pt-5  lg:pb-8">
            {auditionPost.isAcceptingApplication ? (
              <Link
                className="block w-64 rounded-full bg-black py-2 text-center text-lg text-white lg:w-full"
                to={`/auditions/${auditionPost._id}/apply`}
              >
                Submit an application
              </Link>
            ) : (
              <button
                className="w-64 rounded-full bg-gray-200 py-2 text-center text-lg text-gray-500 lg:w-full"
                disabled
                type="button"
              >
                Applications closed
              </button>
            )}
            <button
              className="flex h-11 w-11 items-center justify-center rounded-full border border-black sm:w-64 md:w-80 md:space-x-2 lg:w-full lg:py-3"
              onClick={favoriteHandler}
            >
              {isPending ? (
                <p>Loading... </p>
              ) : (
                <>
                  <HeartIcon
                    className={`h-6 ${
                      checkResponse?.message === 'Found'
                        ? 'text-red-500'
                        : 'text-black'
                    }`}
                  />
                  <span className="hidden md:flex">
                    {checkResponse?.message === 'Found' ? 'Unsave' : 'Save'}
                  </span>
                </>
              )}
            </button>
            {error && (
              <p className="text-sm text-red-500">
                {(error as import('axios').AxiosError<any>).response?.data['message']}
              </p>
            )}
          </div>

          <div className="hidden w-full space-y-2 border-b p-5 text-sm lg:inline-block">
            <h2 className="mb-2 text-sm font-medium sm:text-base">
              About the author
            </h2>
            <div
              className="flex cursor-pointer justify-between sm:justify-start sm:space-x-2"
              onClick={() => navigate(`/profile/${auditionPost?.author?._id}`)}
            >
              <p className="text-sm font-light sm:text-base">Name:</p>
              <span className="flex items-center space-x-1">
                <p className="text-sm sm:text-base">
                  {auditionPost.author?.fullName}
                </p>
                <VerifiedBadge verification={auditionPost.author?.verification} />
              </span>
            </div>
            <div className="flex justify-between sm:justify-start sm:space-x-2">
              <p className="text-sm font-light sm:text-base">posts' count:</p>
              <p className="text-sm sm:text-base">2</p>
            </div>
            <div className="flex justify-between sm:justify-start sm:space-x-2">
              <p className="text-sm font-light sm:text-base">Country:</p>
              <p className="text-sm sm:text-base">
                {auditionPost.author?.address?.country}
              </p>
            </div>
            <div className="flex justify-between sm:justify-start sm:space-x-2">
              <p className="text-sm font-light sm:text-base">Region:</p>
              <p className="text-sm sm:text-base">
                {auditionPost.author?.address?.region}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuditionPost;
