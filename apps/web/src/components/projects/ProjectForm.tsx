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
    <form onSubmit={submit} className="card-pad space-y-4">
      <div>
        <h2 className="section-title">New project</h2>
        <p className="page-subtitle">Give it a name now; you can attach auditions afterwards.</p>
      </div>
      <div>
        <label className="field-label" htmlFor="project-title">
          Title
        </label>
        <input
          id="project-title"
          className="input"
          placeholder="Title (3 - 120 characters)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          maxLength={120}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="field-label" htmlFor="project-type">
            Type
          </label>
          <select
            id="project-type"
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value as CreateProjectRequest['type'])}
          >
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="project-region">
            Region
          </label>
          <input
            id="project-region"
            className="input"
            placeholder="Region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="project-start">
            Start date
          </label>
          <input
            id="project-start"
            className="input"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="project-description">
          Description
        </label>
        <textarea
          id="project-description"
          className="input"
          placeholder="Description"
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      {error && <p className="field-error">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={isPending} className="btn-primary w-full sm:w-auto">
          {isPending ? 'Creating…' : 'Create project'}
        </button>
      </div>
    </form>
  );
}

export default ProjectForm;
