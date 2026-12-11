import {
  CameraIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  FlagIcon,
  MapPinIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';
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

  const unhideImageUpload = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setImageUploadVisibility({ display: 'flex' });
  };
  const unhideEditButton = (e: MouseEvent<HTMLButtonElement>) => {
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
    return (
      <div className="page">
        <p className="text-sm text-ink-soft">Loading profile…</p>
      </div>
    );
  if (error)
    return (
      <div className="page">
        <p className="rounded-card border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {(error as import('axios').AxiosError<any>).response?.data?.['message'] || error.message}
        </p>
      </div>
    );
  if (!user)
    return (
      <div className="page">
        <p className="empty">Profile not found.</p>
      </div>
    );

  const isOwner = user._id === currentUser?.id;

  return (
    <div className="page space-y-6">
      <div
        className={
          'items-center justify-center bg-ink/40 p-4 ' +
          imageUploadVisibility.display +
          ' fixed inset-0 z-50'
        }
      >
        <ImageUpload avatar={user?.avatar} onSave={handleProfileSaved} />
      </div>
      <div
        className={
          'items-center justify-center bg-ink/40 p-4 ' +
          editButtonVisibility.display +
          ' fixed inset-0 z-50'
        }
      >
        <EditProfile user={user} onSave={handleProfileSaved} />
      </div>

      <section className="card-pad">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative shrink-0 self-start sm:self-center">
            <img
              className="h-24 w-24 rounded-full border border-line object-cover md:h-28 md:w-28"
              alt=""
              src={
                user?.avatar ??
                'data:image/jpeg;base64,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'
              }
            />
            {isOwner && (
              <button
                aria-label="Change profile photo"
                className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-ink-soft hover:text-ink"
                onClick={unhideImageUpload}
                type="button"
              >
                <CameraIcon className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="page-title break-words">{user?.fullName}</h1>
              <VerifiedBadge verification={user.verification} className="h-6" />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className={user?.talent ? 'badge-brand' : 'badge-neutral'}>
                {user?.talent ? capitalizeFirstLetter(user.talent) : 'Add your primary talent'}
              </span>
              <p className="flex items-center gap-1 text-sm text-ink-soft">
                <MapPinIcon className="h-4 w-4 text-ink-muted" />
                {user?.address?.region},{' '}
                {user?.address?.country === 'ET'
                  ? 'Ethiopia'
                  : user?.address?.country}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <ShareButton kind="talent" id={user._id} title={user.fullName} />
            {isOwner && (
              <button className="btn-secondary btn-sm" onClick={unhideEditButton} type="button">
                <PencilSquareIcon className="h-4 w-4" />
                Edit profile
              </button>
            )}
            {!isOwner && (
              <button
                className="btn-primary btn-sm"
                disabled={conversationMutation.isPending}
                onClick={() => conversationMutation.mutate({ receiverId: user._id })}
                type="button"
              >
                <ChatBubbleLeftRightIcon className="h-4 w-4" />
                {conversationMutation.isPending ? 'Opening…' : 'Message'}
              </button>
            )}
          </div>
        </div>
      </section>

      {isOwner && (
        <section className="card-pad">
          <div className="flex items-center justify-between gap-3">
            <h2 className="section-title">Profile completeness</h2>
            <span className="text-sm text-ink-soft">
              {completedProfileSections} of {profileSections.length} sections
            </span>
          </div>
          <div
            aria-label={`Profile ${profileCompletion}% complete`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={profileCompletion}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-line-soft"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-brand-600 transition-all"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-5">
            {profileSections.map((section) => (
              <li
                className={`flex items-center gap-2 ${section.complete ? 'text-ink' : 'text-ink-muted'}`}
                key={section.label}
              >
                {section.complete ? (
                  <CheckCircleIcon aria-hidden="true" className="h-5 w-5 text-brand-600" />
                ) : (
                  <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-line mx-0.5" />
                )}
                {section.label}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card-pad space-y-5">
            <div>
              <h2 className="section-title">About</h2>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-soft md:text-base">
                {user?.bio || (isOwner ? 'Add a short bio to introduce yourself.' : '')}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-ink">Other talents</h3>
              <div className="mt-2 flex flex-wrap">
                {user?.otherTalents?.map((talent, idx) => (
                  <CatagoryButton key={`${talent}${idx}`} text={talent} />
                ))}
              </div>
            </div>
          </section>

          <section className="card-pad space-y-5">
            <h2 className="section-title">Portfolio and credentials</h2>
            {user.showcasePics?.length ? (
              <div>
                <h3 className="mb-3 text-sm font-medium text-ink">Showcase</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {user.showcasePics.map((photo, index) => (
                    <img
                      alt={`${user.fullName || 'Talent'} showcase ${index + 1}`}
                      className="aspect-[4/3] w-full rounded-xl border border-line-soft object-cover"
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
                <h3 className="text-sm font-medium text-ink">Portfolio links</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {user.links.map((link) => {
                    const safeLink = externalUrl(link);
                    return (
                      <li key={link}>
                        {safeLink ? (
                          <a className="link break-all" href={safeLink} rel="noopener noreferrer" target="_blank">
                            {link}
                          </a>
                        ) : <span className="break-all text-ink-soft">{link}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
            {user.showcaseVids?.length ? (
              <div>
                <h3 className="text-sm font-medium text-ink">Video work</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {user.showcaseVids.map((video) => {
                    const safeVideo = externalUrl(video);
                    return (
                      <li key={video}>
                        {safeVideo ? (
                          <a className="link break-all" href={safeVideo} rel="noopener noreferrer" target="_blank">
                            {video}
                          </a>
                        ) : <span className="break-all text-ink-soft">{video}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
            {user.certifications?.length ? (
              <div>
                <h3 className="text-sm font-medium text-ink">Certifications</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {user.certifications.map((certification) => (
                    <li className="badge-neutral" key={certification}>{certification}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {!user.showcasePics?.length && !user.links?.length && !user.showcaseVids?.length && !user.certifications?.length && (
              <p className="text-sm text-ink-muted">
                {isOwner ? 'Add work samples and credentials from Edit profile.' : 'No work samples or credentials added yet.'}
              </p>
            )}
          </section>

          <div className="card-pad empty:hidden">
            <ProfileMedia userId={user._id} isOwner={isOwner} />
          </div>

          <section className="card-pad space-y-4">
            <h2 className="section-title">Endorsements</h2>
            {receivedEndorsements?.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Endorsements from past clients
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {receivedEndorsements?.map((received) => (
                  <li className="chip cursor-default" key={received._id}>
                    <span className="avatar h-6 w-6 text-xs">
                      {(typeof received.endorser === 'string'
                        ? 'C'
                        : received.endorser.fullName?.charAt(0) || 'C'
                      ).toUpperCase()}
                    </span>
                    {typeof received.endorser === 'string'
                      ? 'Crew Finder member'
                      : received.endorser.fullName}
                  </li>
                ))}
              </ul>
            )}
            {canEndorse && (
              <div className="space-y-2 border-t border-line-soft pt-4">
                {givenEndorsementsError && (
                  <p className="field-error">
                    Could not load your endorsements.
                  </p>
                )}
                {(endorseUserError || removeEndorsementError) && (
                  <p className="field-error">
                    {(endorseUserError as EndorsementError | undefined)?.response?.data?.message ||
                      (removeEndorsementError as EndorsementError | undefined)?.response?.data?.message ||
                      'Could not update this endorsement.'}
                  </p>
                )}
                <button
                  className={existingEndorsement ? 'btn-danger' : 'btn-primary'}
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
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card-pad">
            <h2 className="section-title">Personal information</h2>
            <dl className="mt-4 divide-y divide-line-soft text-sm">
              {user?.email && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-ink-muted">Email</dt>
                  <dd className="min-w-0 truncate text-right text-ink">{user.email}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Country</dt>
                <dd className="text-right text-ink">{user?.address?.country === 'ET' ? 'Ethiopia' : user?.address?.country}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Region</dt>
                <dd className="text-right text-ink">{user?.address?.region}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Gender</dt>
                <dd className="text-right text-ink">{capitalizeFirstLetter(user?.gender!)}</dd>
              </div>
            </dl>
          </section>

          <VerificationPanel userId={user._id} isOwner={isOwner} />
          {isOwner && (
            <div className="card overflow-hidden empty:hidden">
              <TelegramLinkPanel />
            </div>
          )}

          {!isOwner && (
            <section className="card-pad">
              {reportSubmitted ? (
                <p className="text-sm text-brand-700">Thanks. Your report has been sent for review.</p>
              ) : (
                <>
                  <button
                    className="btn-ghost btn-sm -ml-3"
                    onClick={() => setIsReporting((open) => !open)}
                    type="button"
                  >
                    <FlagIcon className="h-4 w-4" />
                    {isReporting ? 'Cancel report' : 'Report this profile'}
                  </button>
                  {isReporting && (
                    <form className="mt-3 space-y-3" onSubmit={submitReport}>
                      <div>
                        <label className="field-label" htmlFor="reportReason">
                          Tell us what happened
                        </label>
                        <textarea
                          className="input"
                          id="reportReason"
                          maxLength={1000}
                          minLength={10}
                          onChange={(event) => setReportReason(event.target.value)}
                          required
                          rows={4}
                          value={reportReason}
                        />
                      </div>
                      {reportMutation.error && (
                        <p className="field-error">
                          {(reportMutation.error as AxiosError<{ message?: string }>).response?.data?.message || 'Could not submit this report.'}
                        </p>
                      )}
                      <button
                        className="btn-primary btn-sm"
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
        </aside>
      </div>
    </div>
  );
}

export default Profile;
