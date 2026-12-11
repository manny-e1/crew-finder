import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { getOwnAuditionPosts } from '../../services/projectService';

function AttachPostSelect({
  userId,
  attachedIds,
  onAttach,
  isPending,
}: {
  userId: string;
  attachedIds: string[];
  onAttach: (postId: string) => void;
  isPending: boolean;
}) {
  const [selected, setSelected] = useState('');
  const { data: posts, isPending: isLoading } = useQuery({
    queryKey: ['auditionPost', 'own', userId],
    queryFn: () => getOwnAuditionPosts(userId),
  });
  const available = (posts ?? []).filter((post) => !attachedIds.includes(post._id));

  return (
    <div className="card-pad flex flex-col gap-3 sm:flex-row sm:items-center">
      <select
        aria-label="Audition to attach"
        className="input sm:max-w-sm"
        value={selected}
        disabled={isLoading}
        onChange={(e) => setSelected(e.target.value)}
      >
        <option value="">{isLoading ? 'Loading your auditions…' : 'Select an audition to attach'}</option>
        {available.map((post) => (
          <option key={post._id} value={post._id}>
            {post.title}
          </option>
        ))}
      </select>
      <button
        className="btn-primary"
        disabled={!selected || isPending}
        onClick={() => {
          onAttach(selected);
          setSelected('');
        }}
      >
        Attach
      </button>
    </div>
  );
}

export default AttachPostSelect;
