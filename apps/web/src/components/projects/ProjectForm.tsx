import type { CreateProjectRequest } from '@crew-finder/contracts';
import { FormEvent, useState } from 'react';
import { label, PROJECT_TYPES } from './projects';

function ProjectForm({
  onSubmit,
  isPending,
  error,
}: {
  onSubmit: (data: CreateProjectRequest) => void;
  isPending: boolean;
  error?: string;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CreateProjectRequest['type']>('FILM');
  const [description, setDescription] = useState('');
  const [region, setRegion] = useState('');
  const [startDate, setStartDate] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      type,
      ...(description && { description }),
      ...(region && { region }),
      ...(startDate && { startDate }),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-md bg-white p-4 shadow">
      <h2 className="text-lg font-medium">New project</h2>
      <input
        className="w-full rounded border p-2 text-sm"
        placeholder="Title (3 - 120 characters)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        minLength={3}
        maxLength={120}
      />
      <div className="flex flex-wrap gap-3">
        <select
          className="rounded border p-2 text-sm"
          value={type}
          onChange={(e) => setType(e.target.value as CreateProjectRequest['type'])}
        >
          {PROJECT_TYPES.map((t) => (
            <option key={t} value={t}>
              {label(t)}
            </option>
          ))}
        </select>
        <input
          className="rounded border p-2 text-sm"
          placeholder="Region"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        />
        <input
          className="rounded border p-2 text-sm"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
      </div>
      <textarea
        className="w-full rounded border p-2 text-sm"
        placeholder="Description"
        rows={3}
        maxLength={2000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-indigo-700 px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {isPending ? 'Creating…' : 'Create project'}
      </button>
    </form>
  );
}

export default ProjectForm;
