import { MapPinIcon, PencilIcon } from '@heroicons/react/24/solid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useAtom } from 'jotai';
import { FormEvent, MouseEvent, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  editButtonVisibilityAtom,
  imageUploadVisibilityAtom,
} from '../atoms/changeElementVIsibilityAtoms';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import CatagoryButton from '../components/CategoryButton';
import EditProfile from '../components/EditProfile';
import ImageUpload from '../components/ImageUpload';
import {
  deleteEndorsement,
  endorseUser,
  getGivenEndorsements,
  getReceivedEndorsements,
  IEndorsement,
} from '../services/endorsementService';
import { getUserDetail, IUser } from '../services/userService';
import { Role } from '../enums/enums';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';
import { createConversation } from '../services/messagingService';
import { reportUser } from '../services/reportService';
import VerifiedBadge from '../components/trust/VerifiedBadge';
import VerificationPanel from '../components/trust/VerificationPanel';
import ProfileMedia from '../components/media/ProfileMedia';
import ShareButton from '../components/sharing/ShareButton';
import TelegramLinkPanel from '../components/sharing/TelegramLinkPanel';

type EndorsementError = AxiosError<{ message: string } | any>;

function externalUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function Profile() {
  const { id } = useParams();

  const [currentUser, setCurrentUser] = useAtom(currentUserAtom);
  const [isReporting, setIsReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editButtonVisibility, setEditButtonVisibility] = useAtom(
    editButtonVisibilityAtom
  );
  const [imageUploadVisibility, setImageUploadVisibility] = useAtom(
    imageUploadVisibilityAtom
  );

  const {
    isPending,
    data: user,
    error,
  } = useQuery({
    queryKey: ['userDetail', id],

    queryFn: () =>
      getUserDetail(id ?? '')
  });
  const {
    isPending: givenEndorsementsLoading,
    data: givenEndorsements,
    error: givenEndorsementsError,
  } = useQuery({ queryKey: ['givenEndorsements', currentUser?.id], queryFn: getGivenEndorsements, enabled:
      currentUser?.role === Role.proDirector &&
      user?._id !== currentUser?.id &&
      user?.role !== Role.proDirector });
  const {
    isPending: receivedEndorsementsLoading,
    data: receivedEndorsements,
    error: receivedEndorsementsError,
  } = useQuery({
    queryKey: ['receivedEndorsements', id],
    queryFn: () => getReceivedEndorsements(id ?? ''),
    enabled: id != undefined && user?.role !== Role.proDirector
  });
  const {
    isPending: endorseUserLoading,
    error: endorseUserError,
    mutate: createEndorsement,
  } = useMutation<any, EndorsementError, { endorseeId: string }>({ mutationFn: endorseUser, onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['givenEndorsements', currentUser?.id] });
      queryClient.invalidateQueries({ queryKey: ['receivedEndorsements', id] });
    } });
  const {
    isPending: removeEndorsementLoading,
    error: removeEndorsementError,
    mutate: removeEndorsement,
  } = useMutation<any, EndorsementError, string>({ mutationFn: deleteEndorsement, onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['givenEndorsements', currentUser?.id] });
      queryClient.invalidateQueries({ queryKey: ['receivedEndorsements', id] });
    } });

  const canEndorse =
    currentUser?.role === Role.proDirector &&
    currentUser.id !== id &&
    user?.role !== Role.proDirector;
  const existingEndorsement = givenEndorsements?.find((given) => {
    const endorseeId =
      typeof given.endorsee === 'string' ? given.endorsee : given.endorsee?._id;
    return endorseeId === id;
  });

  const endorseHandler = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (id) createEndorsement({ endorseeId: id });
  };

  const removeEndorsementHandler = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (existingEndorsement) removeEndorsement(existingEndorsement._id);
  };

  const unhideImageUpload = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setImageUploadVisibility({ display: 'flex' });
  };
  const unhideEditButton = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setEditButtonVisibility({ display: 'flex' });
  };

  const handleProfileSaved = (updatedUser: IUser & { token?: string }) => {
    queryClient.setQueryData<IUser>(['userDetail', id], (existing) =>
      existing ? { ...existing, ...updatedUser } : updatedUser
    );
    if (currentUser?.id === updatedUser._id) {
      const nextCurrentUser = {
        ...currentUser,
        id: updatedUser._id,
        token: updatedUser.token || currentUser.token,
        role: updatedUser.role,
        talent: updatedUser.talent || currentUser.talent,
      };
      setCurrentUser(nextCurrentUser);
      const storedUser = localStorage.getItem('currentUser');
      if (storedUser) {
        localStorage.setItem(
          'currentUser',
          JSON.stringify({ ...JSON.parse(storedUser), ...updatedUser, id: updatedUser._id })
        );
      }
    }
  };

  const profileSections = [
    { label: 'Full name', complete: Boolean(user?.fullName?.trim()) },
    { label: 'Profile photo', complete: Boolean(user?.avatar) },
    { label: 'Bio', complete: Boolean(user?.bio?.trim()) },
    {
      label: 'Location',
      complete: Boolean(user?.address?.country && user?.address?.region),
    },
    {
      label: 'Portfolio',
      complete: Boolean(
        user?.links?.length || user?.showcasePics?.length || user?.showcaseVids?.length || user?.certifications?.length
      ),
    },
  ];
  const completedProfileSections = profileSections.filter((section) => section.complete).length;
  const profileCompletion = Math.round(
    (completedProfileSections / profileSections.length) * 100
  );
  const conversationMutation = useMutation({ mutationFn: createConversation, onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ['conversations', currentUser?.id] });
      navigate('/messages', { state: { conversationId: conversation._id } });
    } });
  const reportMutation = useMutation({ mutationFn: reportUser, onSuccess: () => {
      setReportReason('');
      setIsReporting(false);
      setReportSubmitted(true);
    } });
  const submitReport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;
    reportMutation.mutate({ reportedUser: id, reason: reportReason.trim() });
  };

  if (isPending)
    return <div className="flex w-full justify-center">Loading...</div>;
  if (error)
    return (
      <p className="flex justify-center bg-red-500">
        {(error as import('axios').AxiosError<any>).response?.data?.['message'] || error.message}
      </p>
    );
  if (!user) return <p className="flex justify-center">Profile not found.</p>;

  return (
    <div>
      <div className="relative mx-auto mt-5 border lg:max-w-5xl">
        <div
          className={
            'items-center justify-center bg-transparent ' +
            imageUploadVisibility.display +
            ' absolute inset-x-0 inset-y-0 z-10'
          }
        >
          <ImageUpload avatar={user?.avatar} onSave={handleProfileSaved} />
        </div>
        <div
          className={
            'items-center justify-center bg-transparent ' +
            editButtonVisibility.display +
            ' absolute inset-x-0 inset-y-0 z-10'
          }
        >
          <EditProfile user={user} onSave={handleProfileSaved} />
        </div>
        <div className="relative flex w-full items-center border-b-2 py-4 px-5 md:mx-10 md:my-5">
          <div className="relative">
            <img
              className="h-20 w-20 rounded-full"
              alt=""
              src={
                user?.avatar ??
                'data:image/jpeg;base64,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'
              }
            />
            {user?._id === currentUser?.id && (
              <div
                className="absolute top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white"
                onClick={unhideImageUpload}
              >
                <PencilIcon className="h-4  " />
              </div>
            )}
          </div>
          <div className="items-center pl-4  sm:pl-8">
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl">{user?.fullName}</h1>
              <VerifiedBadge verification={user.verification} className="h-6" />
              <ShareButton kind="talent" id={user._id} title={user.fullName} />
            </div>
            <p className="flex items-center text-sm">
              <MapPinIcon className="h-4 pr-1 text-blue-600" />{' '}
              {user?.address?.region},{' '}
              {user?.address?.country === 'ET'
                ? 'Ethiopia'
                : user?.address?.country}
            </p>
          </div>
          {user?._id !== currentUser?.id && (
            <button
              className="ml-auto rounded bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50"
              disabled={conversationMutation.isPending}
              onClick={() => conversationMutation.mutate({ receiverId: user._id })}
              type="button"
            >
              {conversationMutation.isPending ? 'Opening…' : 'Message'}
            </button>
          )}
        </div>{' '}
        {user?._id === currentUser?.id && (
          <section className="border-b-2 py-4 px-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Profile completeness</h2>
              <span className="text-sm text-gray-600">
                {completedProfileSections} of {profileSections.length} sections
              </span>
            </div>
            <div
              aria-label={`Profile ${profileCompletion}% complete`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={profileCompletion}
              className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200"
              role="progressbar"
            >
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
            <ul className="mt-3 grid gap-1 text-sm text-gray-600 sm:grid-cols-2">
              {profileSections.map((section) => (
                <li key={section.label}>
                  <span aria-hidden="true">{section.complete ? '✓' : '○'}</span>{' '}
                  {section.label}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="space-y-2 border-b-2 py-3 px-5">
          {user?._id === currentUser?.id && (
            <div className=" flex items-center space-x-6 ">
              <h2 className="text-xl">Edit Profile</h2>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full border-2"
                onClick={unhideEditButton}
              >
                <PencilIcon className="h-5" />
              </div>
            </div>
          )}
          <div className="space-y-4">
            <h2 className="text-xl font-bold">
              {user?.talent ? capitalizeFirstLetter(user.talent) : 'Add your primary talent'}
            </h2>
            <p className="text-sm font-light md:text-base">
              {user?.bio || (user?._id === currentUser?.id ? 'Add a short bio to introduce yourself.' : '')}
            </p>
          </div>
        </div>
        <div className="border-b-2 py-3 px-5">
          <h2 className="font-bold">Other Talents</h2>
          <div className="mt-1">
            {user?.otherTalents?.map((talent, idx) => (
              <CatagoryButton key={`${talent}${idx}`} text={talent} />
            ))}
          </div>
        </div>
        <div className="">
          <h2 className="px-5 pt-3 text-xl  font-bold">Personal Information</h2>
          {user?.email && (
            <div className="flex justify-between px-5 pb-2">
              <div className="flex items-center space-x-4">
                <h3>Email:</h3>
                <p className="font-light">{user.email}</p>
              </div>
            </div>
          )}
          <div className="px-5 pb-2 ">
            <div className="flex justify-between">
              <h3>Location</h3>
            </div>
            <div className="flex space-x-4 pl-3 text-sm">
              <h4>Country:</h4>
              <p className="font-light">{user?.address?.country}</p>
            </div>
            <div className="flex space-x-4 pl-3 text-sm">
              <h4>Region:</h4>
              <p className="font-light">{user?.address?.region}</p>
            </div>
          </div>
          <div className="flex justify-between border-b-2 px-5 pb-2">
            <div className="flex items-center space-x-4">
              <h3>Gender:</h3>
              <p className="font-light">
                {capitalizeFirstLetter(user?.gender!)}
              </p>
            </div>
          </div>
        </div>
        <section className="space-y-4 border-b-2 px-5 py-4">
          <h2 className="text-xl font-bold">Portfolio and credentials</h2>
          {user.showcasePics?.length ? (
            <div>
              <h3 className="mb-2 font-semibold">Showcase</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {user.showcasePics.map((photo, index) => (
                  <img
                    alt={`${user.fullName || 'Talent'} showcase ${index + 1}`}
                    className="h-40 w-full rounded-lg object-cover"
                    key={`${photo}${index}`}
                    loading="lazy"
                    src={externalUrl(photo) || ''}
                  />
                ))}
              </div>
            </div>
          ) : null}
          {user.links?.length ? (
            <div>
              <h3 className="font-semibold">Portfolio links</h3>
              <ul className="mt-1 list-inside list-disc space-y-1">
                {user.links.map((link) => {
                  const safeLink = externalUrl(link);
                  return (
                    <li key={link}>
                      {safeLink ? (
                        <a className="break-all text-indigo-700 underline" href={safeLink} rel="noopener noreferrer" target="_blank">
                          {link}
                        </a>
                      ) : <span className="break-all">{link}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {user.showcaseVids?.length ? (
            <div>
              <h3 className="font-semibold">Video work</h3>
              <ul className="mt-1 list-inside list-disc space-y-1">
                {user.showcaseVids.map((video) => {
                  const safeVideo = externalUrl(video);
                  return (
                    <li key={video}>
                      {safeVideo ? (
                        <a className="break-all text-indigo-700 underline" href={safeVideo} rel="noopener noreferrer" target="_blank">
                          {video}
                        </a>
                      ) : <span className="break-all">{video}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {user.certifications?.length ? (
            <div>
              <h3 className="font-semibold">Certifications</h3>
              <ul className="mt-1 list-inside list-disc space-y-1 text-gray-700">
                {user.certifications.map((certification) => <li key={certification}>{certification}</li>)}
              </ul>
            </div>
          ) : null}
          {!user.showcasePics?.length && !user.links?.length && !user.showcaseVids?.length && !user.certifications?.length && (
            <p className="text-sm text-gray-500">
              {user._id === currentUser?.id ? 'Add work samples and credentials from Edit Profile.' : 'No work samples or credentials added yet.'}
            </p>
          )}
        </section>
        <ProfileMedia userId={user._id} isOwner={user._id === currentUser?.id} />
        <VerificationPanel userId={user._id} isOwner={user._id === currentUser?.id} />
        {user._id === currentUser?.id && <TelegramLinkPanel />}
        <div className="flex justify-between border-b-2 py-3 px-5">
          <div className="">
            <h2 className="font-bold">Endorsements</h2>
            {receivedEndorsements?.length === 0 ? (
              <p className="text-sm font-light">
                Endorsements from past clients
              </p>
            ) : (
              receivedEndorsements?.map((received) => (
                <p key={received._id}>
                  {typeof received.endorser === 'string'
                    ? 'Crew Finder member'
                    : received.endorser.fullName}
                </p>
              ))
            )}
          </div>
        </div>
        {/* <div className="py-3 px-5 border-b-2 flex justify-between">
          <div className="">
            <h2 className="font-bold">Certifications</h2>
            <p className="text-sm font-light">
              Add certifications to highlight your best skills
            </p>
          </div>
          <button className="border-2 h-8 w-8 flex justify-center items-center rounded-full">
            <p className="text-2xl font-light">+</p>
          </button>
        </div> */}
      </div>
      {canEndorse && (
        <div className="mx-auto mt-4 max-w-3xl">
          {givenEndorsementsError && (
            <p className="mb-2 text-center text-sm text-red-600">
              Could not load your endorsements.
            </p>
          )}
          {(endorseUserError || removeEndorsementError) && (
            <p className="mb-2 text-center text-sm text-red-600">
              {(endorseUserError as EndorsementError | undefined)?.response?.data?.message ||
                (removeEndorsementError as EndorsementError | undefined)?.response?.data?.message ||
                'Could not update this endorsement.'}
            </p>
          )}
          <button
            className={`mx-auto flex rounded-full py-2 px-4 text-white disabled:opacity-50 ${existingEndorsement ? 'bg-red-600' : 'bg-green-600'}`}
            disabled={givenEndorsementsLoading || endorseUserLoading || removeEndorsementLoading}
            onClick={existingEndorsement ? removeEndorsementHandler : endorseHandler}
            type="button"
          >
            {givenEndorsementsLoading
              ? 'Checking…'
              : endorseUserLoading
                ? 'Endorsing…'
                : removeEndorsementLoading
                  ? 'Removing…'
                  : existingEndorsement
                    ? 'Remove endorsement'
                    : 'Endorse profile'}
          </button>
        </div>
      )}
      {currentUser?.id !== user._id && (
        <section className="mx-auto mt-6 max-w-3xl rounded-lg border bg-white p-5">
          {reportSubmitted ? (
            <p className="text-sm text-green-700">Thanks. Your report has been sent for review.</p>
          ) : (
            <>
              <button
                className="text-sm text-gray-600 underline"
                onClick={() => setIsReporting((open) => !open)}
                type="button"
              >
                {isReporting ? 'Cancel report' : 'Report this profile'}
              </button>
              {isReporting && (
                <form className="mt-3 space-y-3" onSubmit={submitReport}>
                  <label className="block text-sm font-medium" htmlFor="reportReason">
                    Tell us what happened
                  </label>
                  <textarea
                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    id="reportReason"
                    maxLength={1000}
                    minLength={10}
                    onChange={(event) => setReportReason(event.target.value)}
                    required
                    rows={4}
                    value={reportReason}
                  />
                  {reportMutation.error && (
                    <p className="text-sm text-red-600">
                      {(reportMutation.error as AxiosError<{ message?: string }>).response?.data?.message || 'Could not submit this report.'}
                    </p>
                  )}
                  <button
                    className="rounded bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                    disabled={reportReason.trim().length < 10 || reportMutation.isPending}
                    type="submit"
                  >
                    {reportMutation.isPending ? 'Sending…' : 'Submit report'}
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default Profile;
