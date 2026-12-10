import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
      <section className="flex items-center gap-2 rounded border bg-white p-4 text-sm">
        <VerifiedBadge verification={badge} className="h-5" />
        <span>Your profile carries a {badge === 'VERIFIED' ? 'Verified' : 'Notable'} badge.</span>
      </section>
    );
  }
  if (request?.status === 'pending') {
    return (
      <section className="rounded border bg-white p-4 text-sm">
        Your verification request is waiting for review.
      </section>
    );
  }

  const linkList = links.split('\n').map((l) => l.trim()).filter(Boolean);
  const valid = note.trim().length >= 20 && linkList.length >= 1 && linkList.length <= 5;

  return (
    <section className="space-y-3 rounded border bg-white p-4 text-sm">
      <h2 className="font-semibold">Get verified</h2>
      {request?.status === 'rejected' && (
        <p className="rounded bg-red-50 p-3 text-red-800">
          Your last request was not approved: {request.adminNote}
        </p>
      )}
      <p className="text-gray-600">
        Tell us who you are and link to your work. Do not send ID documents.
      </p>
      <label className="block font-medium" htmlFor="verification-note">Note</label>
      <textarea
        className="w-full rounded border-gray-300 text-sm"
        id="verification-note"
        maxLength={1000}
        onChange={(event) => setNote(event.target.value)}
        rows={4}
        value={note}
      />
      <label className="block font-medium" htmlFor="verification-links">
        Links (one per line, up to 5)
      </label>
      <textarea
        className="w-full rounded border-gray-300 text-sm"
        id="verification-links"
        onChange={(event) => setLinks(event.target.value)}
        placeholder="https://"
        rows={3}
        value={links}
      />
      <button
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        disabled={!valid || submit.isPending}
        onClick={() => submit.mutate({ note: note.trim(), links: linkList })}
        type="button"
      >
        Request verification
      </button>
      {submit.error && (
        <p className="text-red-600">Could not send your request. Check the links and try again.</p>
      )}
    </section>
  );
}

export default VerificationPanel;
