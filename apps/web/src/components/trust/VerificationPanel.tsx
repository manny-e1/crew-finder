import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ClockIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { getUserDetail } from '../../services/userService';
import {
  getMyVerificationRequest,
  requestVerification,
} from '../../services/verificationService';
import VerifiedBadge from './VerifiedBadge';

function VerificationPanel({ userId, isOwner }: { userId: string; isOwner: boolean }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const [links, setLinks] = useState('');
  const { data: request, isPending } = useQuery({
    queryKey: ['myVerification', userId],
    queryFn: getMyVerificationRequest,
    enabled: isOwner,
  });
  const { data: user, isPending: userPending } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUserDetail(userId),
    enabled: isOwner,
  });
  const submit = useMutation({
    mutationFn: requestVerification,
    onSuccess: () => {
      setNote('');
      setLinks('');
      return queryClient.invalidateQueries({ queryKey: ['myVerification', userId] });
    },
  });

  if (!isOwner || isPending || userPending) return null;

  const badge = user?.verification;
  if (badge && badge !== 'ENDORSED') {
    return (
      <section className="card-pad flex items-center gap-3 text-sm text-ink-soft">
        <VerifiedBadge verification={badge} className="h-5" />
        <span>Your profile carries a {badge === 'VERIFIED' ? 'Verified' : 'Notable'} badge.</span>
      </section>
    );
  }
  if (request?.status === 'pending') {
    return (
      <section className="card-pad flex items-start gap-3 text-sm text-ink-soft">
        <ClockIcon className="h-5 w-5 shrink-0 text-ink-muted" />
        <span>Your verification request is waiting for review.</span>
      </section>
    );
  }

  const linkList = links.split('\n').map((l) => l.trim()).filter(Boolean);
  const valid = note.trim().length >= 20 && linkList.length >= 1 && linkList.length <= 5;

  return (
    <section className="card-pad space-y-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <ShieldCheckIcon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="section-title">Get verified</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            Tell us who you are and link to your work. Do not send ID documents.
          </p>
        </div>
      </div>
      {request?.status === 'rejected' && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Your last request was not approved: {request.adminNote}
        </p>
      )}
      <div>
        <label className="field-label" htmlFor="verification-note">Note</label>
        <textarea
          className="input"
          id="verification-note"
          maxLength={1000}
          onChange={(event) => setNote(event.target.value)}
          rows={4}
          value={note}
        />
        <p className="field-hint">At least 20 characters.</p>
      </div>
      <div>
        <label className="field-label" htmlFor="verification-links">
          Links
        </label>
        <textarea
          className="input"
          id="verification-links"
          onChange={(event) => setLinks(event.target.value)}
          placeholder="https://"
          rows={3}
          value={links}
        />
        <p className="field-hint">One per line, up to 5.</p>
      </div>
      <button
        className="btn-primary w-full"
        disabled={!valid || submit.isPending}
        onClick={() => submit.mutate({ note: note.trim(), links: linkList })}
        type="button"
      >
        Request verification
      </button>
      {submit.error && (
        <p className="field-error">Could not send your request. Check the links and try again.</p>
      )}
    </section>
  );
}

export default VerificationPanel;
