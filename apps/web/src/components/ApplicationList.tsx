import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useQuery } from '@tanstack/react-query';

import { useAtom } from 'jotai';
import { MouseEvent, useState } from 'react';
import { applicationVisibilityAtom } from '../atoms/changeElementVIsibilityAtoms';
import {
  getApplicationsForAuditionPosts,
  IApplication,
} from '../services/applicationService';
import VerifiedBadge from './trust/VerifiedBadge';
import StatusBadge from './pipeline/StatusBadge';

function ApplicationList({ auditionPostId }: { auditionPostId: string }) {
  const {
    error,
    data: applications,
    isPending,
  } = useQuery({
    queryKey: ['applications', auditionPostId],

    queryFn: () =>
      getApplicationsForAuditionPosts(auditionPostId)
  });

  const [search, setSearch] = useState('');
  const searchApplication = applications?.filter(
    (application: IApplication) =>
      application?.applicantId?.fullName
        ?.toLowerCase()
        .includes(search.toLowerCase()) ||
      application?.auditionPostId?.author?.fullName
        ?.toLowerCase()
        .includes(search.toLowerCase())
  );
  if (isPending)
    return <div className="empty">Loading applications...</div>;
  if (error)
    return <div className="empty text-red-600">{error.message}</div>;
  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <MagnifyingGlassIcon
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          className="input rounded-full pl-10"
          aria-label="Search applications"
          placeholder="Search by name"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {searchApplication?.length ? (
        <ul className="card divide-y divide-line-soft">
          {searchApplication.map((application) => (
            <li className="p-4 sm:p-5" key={application._id}>
              <ApplicationCard application={application} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">
          {search.trim()
            ? 'No applications match your search.'
            : 'No applications have been submitted yet.'}
        </p>
      )}
    </div>
  );
}

function ApplicationCard({ application }: { application: IApplication }) {
  const [_, setApplicationVisibility] = useAtom(applicationVisibilityAtom);
  const clickHandler = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setApplicationVisibility({ display: 'flex', application });
  };
  const name = application?.applicantId?.fullName || application?.applicantId?._id;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="avatar h-11 w-11 text-sm">
          {name?.charAt(0)?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h4 className="truncate font-medium text-ink">{name}</h4>
            <VerifiedBadge verification={application?.applicantId?.verification} />
          </div>
          <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">
            {application?.applicationLetter}
          </p>
          <button
            className="link mt-1 text-sm"
            onClick={(e) => clickHandler(e)}
            type="button"
          >
            Read more
          </button>
        </div>
      </div>
      <StatusBadge className="shrink-0" status={application.applicationStatus} />
    </div>
  );
}

export default ApplicationList;
