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
    <form onSubmit={submit} className="card-pad space-y-4">
      <h3 className="section-title">Add a member</h3>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <div>
          <label className="field-label" htmlFor="member-name">
            Name
          </label>
          <input
            id="member-name"
            className="input"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={120}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="member-role">
            Role title
          </label>
          <input
            id="member-role"
            className="input"
            placeholder="Role title"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            required
            maxLength={120}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="member-department">
            Department
          </label>
          <select
            id="member-department"
            className="input"
            value={department}
            onChange={(e) => setDepartment(e.target.value as AddProjectMemberRequest['department'])}
          >
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {label(d)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={isPending} className="btn-primary">
          Add member
        </button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </form>
  );
}

export default AddMemberForm;
