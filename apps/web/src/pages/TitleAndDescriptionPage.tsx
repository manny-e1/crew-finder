import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { useAtom } from 'jotai';
import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { titleAndDescriptionAtom } from '../atoms/localStorageAtoms';
import PostSteps from '../components/PostSteps';

function TitleAndDescriptionPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [_, setTitleAndDescription] = useAtom(titleAndDescriptionAtom);
  const submitHandler = (e: FormEvent<HTMLElement>) => {
    e.preventDefault();
    setTitleAndDescription({ title, text: description });
    navigate('/post/talents');
  };

  return (
    <div className="page-narrow">
      <PostSteps step1={true} />
      <div className="mb-6">
        <h1 className="page-title">Post a role</h1>
        <p className="page-subtitle">
          Start with a clear title and a short description of what you need.
        </p>
      </div>
      <form className="card-pad space-y-6" onSubmit={submitHandler}>
        <div>
          <label htmlFor="title" className="field-label">
            Role title
          </label>
          <input
            className="input"
            type="text"
            name="title"
            id="title"
            autoComplete="title"
            placeholder="e.g. Lead actress for a short drama film"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {title.length <= 0 && (
            <div className="mt-3 rounded-xl bg-canvas px-4 py-3 text-sm">
              <p className="font-medium text-ink">Example titles</p>
              <ul className="mt-1.5 list-inside list-disc space-y-1 text-ink-soft">
                <li>
                  Lead actor for a feature drama shooting in Bahir Dar
                </li>
                <li>
                  Sound recordist for a three day commercial shoot in Addis
                </li>
              </ul>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="description" className="field-label">
            Description
          </label>
          <p className="mb-2 text-sm text-ink-soft">
            This is how talent figures out what you need and why you’re great to
            work with! Include your expectations about the task or deliverable,
            what you’re looking for in a work relationship, and anything unique
            about your project, team, or company.
          </p>
          <textarea
            className="input"
            name="text"
            id="description"
            rows={10}
            autoComplete="description"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <p className="field-hint">
            Use at least 11 characters for the title and 21 for the description.
          </p>
        </div>
        <div className="flex items-center justify-end border-t border-line-soft pt-5">
          <button
            type="submit"
            className="btn-primary w-full sm:w-auto"
            disabled={title.length <= 10 || description.length <= 20}
          >
            Continue
            <ArrowRightIcon aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

export default TitleAndDescriptionPage;
