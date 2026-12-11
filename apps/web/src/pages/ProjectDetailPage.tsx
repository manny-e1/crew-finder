import { ArrowLeftIcon, ChartBarIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import StatusBadge from '../components/pipeline/StatusBadge';
import { COLUMN_ORDER } from '../components/pipeline/pipeline';
import AddMemberForm from '../components/projects/AddMemberForm';
import AttachPostSelect from '../components/projects/AttachPostSelect';
import { label, PROJECT_STATUSES } from '../components/projects/projects';
import RosterTable from '../components/projects/RosterTable';
import {
  addMember,
  attachAuditionPost,
  deleteProject,
  detachAuditionPost,
  getProject,
  getRoster,
  projectErrorMessage,
  removeMember,
  updateProject,
} from '../services/projectService';

type Tab = 'auditions' | 'roster';

function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser] = useAtom(currentUserAtom);
  const [tab, setTab] = useState<Tab>('auditions');

  const { data: project, isPending, error } = useQuery({
    queryKey: ['project', 'detail', id],
    queryFn: () => getProject(id!),
    enabled: id !== undefined,
  });
  const { data: roster } = useQuery({
    queryKey: ['project', 'roster', id],
    queryFn: () => getRoster(id!),
    enabled: id !== undefined && !!project,
  });
  const isOwner = !!project && project.owner === currentUser?.id;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['project'] }),
      queryClient.invalidateQueries({ queryKey: ['projects'] }),
      queryClient.invalidateQueries({ queryKey: ['auditionPost'] }),
    ]);
  const attach = useMutation({ mutationFn: attachAuditionPost, onSuccess: refresh });
  const detach = useMutation({ mutationFn: detachAuditionPost, onSuccess: refresh });
  const setStatus = useMutation({ mutationFn: updateProject, onSuccess: refresh });
  const add = useMutation({ mutationFn: addMember, onSuccess: refresh });
  const remove = useMutation({ mutationFn: removeMember, onSuccess: refresh });
  const destroy = useMutation({
    mutationFn: deleteProject,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/projects');
    },
  });

  if (isPending) return <p className="page text-center text-sm text-ink-soft">Loading project…</p>;
  if (error) return <p className="page text-center text-sm text-red-600">{projectErrorMessage(error)}</p>;

  const tabClass = (name: Tab) => `tab ${tab === name ? 'tab-active' : ''}`;
  const mutationError = [attach, detach, setStatus, remove, destroy].find((m) => m.error)?.error;

  return (
    <main className="page space-y-6">
      <div className="space-y-4">
        <Link className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink" to="/projects">
          <ArrowLeftIcon className="h-4 w-4" />
          All projects
        </Link>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h1 className="page-title break-words">{project.title}</h1>
            <p className="page-subtitle">
              {label(project.type)}
              {project.region ? ` · ${project.region}` : ''}
              {project.startDate ? ` · starts ${new Date(project.startDate).toLocaleDateString()}` : ''}
            </p>
            {project.description && <p className="mt-3 max-w-2xl text-sm text-ink-soft">{project.description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <select
              aria-label="Project status"
              className="input w-auto py-2"
              value={project.status}
              disabled={setStatus.isPending}
              onChange={(e) => setStatus.mutate({ id: project._id, status: e.target.value as typeof project.status })}
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {label(status)}
                </option>
              ))}
            </select>
            <button
              className="btn-danger btn-sm py-2"
              onClick={() => {
                if (window.confirm('Delete this project? Its auditions are kept.')) destroy.mutate(project._id);
              }}
            >
              <TrashIcon className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      </div>
      {mutationError && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{projectErrorMessage(mutationError)}</p>
      )}

      <div className="flex gap-6 border-b border-line">
        <button className={tabClass('auditions')} onClick={() => setTab('auditions')}>
          Auditions
        </button>
        <button className={tabClass('roster')} onClick={() => setTab('roster')}>
          Cast and crew
        </button>
      </div>

      {tab === 'auditions' ? (
        <section className="space-y-4">
          {project.posts.length === 0 && <p className="empty">No auditions attached yet.</p>}
          {project.posts.map((post) => (
            <div key={post._id} className="card-pad space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Link className="font-semibold text-ink hover:text-brand-700" to={`/auditions/${post._id}`}>
                  {post.title}
                </Link>
                <div className="flex flex-wrap gap-2">
                  <Link className="btn-secondary btn-sm" to={`/auditions/${post._id}/pipeline`}>
                    <ChartBarIcon className="h-4 w-4" />
                    Pipeline board
                  </Link>
                  <button
                    className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-700"
                    disabled={detach.isPending}
                    onClick={() => detach.mutate({ projectId: project._id, postId: post._id })}
                  >
                    Detach
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-soft">
                <span>
                  <span className="font-medium text-ink">{post.applicationCount}</span> applications
                </span>
                {COLUMN_ORDER.filter((status) => post.statusCounts[status]).map((status) => (
                  <span key={status} className="inline-flex items-center gap-1.5">
                    <StatusBadge status={status} />
                    <span className="font-medium text-ink">{post.statusCounts[status]}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
          {isOwner && (
            <AttachPostSelect
              userId={currentUser!.id}
              attachedIds={project.posts.map((post) => post._id)}
              isPending={attach.isPending}
              onAttach={(postId) => attach.mutate({ projectId: project._id, postId })}
            />
          )}
        </section>
      ) : (
        <section className="space-y-8">
          {!roster ? (
            <p className="py-12 text-center text-sm text-ink-soft">Loading cast and crew…</p>
          ) : (
            <>
              <RosterTable
                title="Cast"
                members={roster.cast}
                removingId={remove.variables?.memberId}
                onRemove={(memberId) => remove.mutate({ projectId: project._id, memberId })}
              />
              <RosterTable
                title="Crew"
                members={roster.crew}
                removingId={remove.variables?.memberId}
                onRemove={(memberId) => remove.mutate({ projectId: project._id, memberId })}
              />
              <section className="space-y-3">
                <h3 className="section-title">Open roles</h3>
                {roster.openRoles.length === 0 ? (
                  <p className="empty py-8">Every attached audition has a booking.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {roster.openRoles.map((post) => (
                      <li key={post._id}>
                        <Link className="chip" to={`/auditions/${post._id}/pipeline`}>
                          {post.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
          {isOwner && (
            <AddMemberForm
              isPending={add.isPending}
              error={add.error ? projectErrorMessage(add.error) : undefined}
              onSubmit={(data, reset) => add.mutate({ projectId: project._id, ...data }, { onSuccess: reset })}
            />
          )}
        </section>
      )}
    </main>
  );
}

export default ProjectDetailPage;
