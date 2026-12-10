import type { AddProjectMemberRequest } from '@crew-finder/contracts';
import { FormEvent, useState } from 'react';
import { DEPARTMENTS, label } from './projects';

function AddMemberForm({
  onSubmit,
  isPending,
  error,
}: {
  onSubmit: (data: AddProjectMemberRequest, reset: () => void) => void;
  isPending: boolean;
  error?: string;
}) {
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [department, setDepartment] = useState<AddProjectMemberRequest['department']>('CREW');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ name, roleTitle, department }, () => {
      setName('');
      setRoleTitle('');
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        className="rounded border p-2 text-sm"
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        maxLength={120}
      />
      <input
        className="rounded border p-2 text-sm"
        placeholder="Role title"
        value={roleTitle}
        onChange={(e) => setRoleTitle(e.target.value)}
        required
        maxLength={120}
      />
      <select
        className="rounded border p-2 text-sm"
        value={department}
        onChange={(e) => setDepartment(e.target.value as AddProjectMemberRequest['department'])}
      >
        {DEPARTMENTS.map((d) => (
          <option key={d} value={d}>
            {label(d)}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-indigo-700 px-3 py-2 text-sm text-white disabled:opacity-50"
      >
        Add member
      </button>
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </form>
  );
}

export default AddMemberForm;
