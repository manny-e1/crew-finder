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

  if (isPending) return <p className="mt-10 text-center">Loading project…</p>;
  if (error) return <p className="mt-10 text-center text-red-600">{projectErrorMessage(error)}</p>;

  const tabClass = (name: Tab) =>
    `px-4 py-1 ${tab === name ? 'border-b-2 border-blue-900 font-bold' : 'text-gray-600 hover:bg-slate-100'}`;
  const mutationError = [attach, detach, setStatus, remove, destroy].find((m) => m.error)?.error;

  return (
    <main className="mx-auto mt-8 max-w-5xl space-y-5 px-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link className="text-sm text-indigo-700 hover:underline" to="/projects">
            All projects
          </Link>
          <h1 className="text-2xl font-semibold">{project.title}</h1>
          <p className="text-sm text-gray-600">
            {label(project.type)}
            {project.region ? ` · ${project.region}` : ''}
            {project.startDate ? ` · starts ${new Date(project.startDate).toLocaleDateString()}` : ''}
          </p>
          {project.description && <p className="mt-2 text-sm">{project.description}</p>}
        </div>
        <div className="flex items-center gap-3">
          <select
            className="rounded border p-1 text-sm"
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
            className="text-sm text-red-600 hover:underline"
            onClick={() => {
              if (window.confirm('Delete this project? Its auditions are kept.')) destroy.mutate(project._id);
            }}
          >
            Delete
          </button>
        </div>
      </div>
      {mutationError && <p className="text-sm text-red-600">{projectErrorMessage(mutationError)}</p>}

      <div className="flex border-b">
        <button className={tabClass('auditions')} onClick={() => setTab('auditions')}>
          Auditions
        </button>
        <button className={tabClass('roster')} onClick={() => setTab('roster')}>
          Cast and crew
        </button>
      </div>

      {tab === 'auditions' ? (
        <section className="space-y-4">
          {project.posts.length === 0 && <p className="text-sm text-gray-500">No auditions attached yet.</p>}
          {project.posts.map((post) => (
            <div key={post._id} className="space-y-2 rounded-md bg-white p-4 shadow">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link className="font-medium text-indigo-700 hover:underline" to={`/auditions/${post._id}`}>
                  {post.title}
                </Link>
                <div className="flex gap-4 text-sm">
                  <Link className="text-indigo-700 hover:underline" to={`/auditions/${post._id}/pipeline`}>
                    Pipeline board
                  </Link>
                  <button
                    className="text-red-600 hover:underline disabled:opacity-50"
                    disabled={detach.isPending}
                    onClick={() => detach.mutate({ projectId: project._id, postId: post._id })}
                  >
                    Detach
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <span>{post.applicationCount} applications</span>
                {COLUMN_ORDER.filter((status) => post.statusCounts[status]).map((status) => (
                  <span key={status} className="flex items-center gap-1">
                    <StatusBadge status={status} />
                    {post.statusCounts[status]}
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
        <section className="space-y-6">
          {!roster ? (
            <p className="text-center">Loading cast and crew…</p>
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
              <section>
                <h3 className="mb-2 text-base font-medium">Open roles</h3>
                {roster.openRoles.length === 0 ? (
                  <p className="text-sm text-gray-500">Every attached audition has a booking.</p>
                ) : (
                  <ul className="list-inside list-disc text-sm">
                    {roster.openRoles.map((post) => (
                      <li key={post._id}>
                        <Link className="text-indigo-700 hover:underline" to={`/auditions/${post._id}/pipeline`}>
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
