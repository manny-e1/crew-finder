import { CheckIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

const PostSteps = ({
  step1,
  step2,
  step3,
}: {
  step1?: boolean;
  step2?: boolean;
  step3?: boolean;
}) => {
  const steps = [
    { label: 'Title and description', to: '/post/title-description', enabled: step1 },
    { label: 'Talents', to: '/post/talents', enabled: step2 },
    { label: 'Other requirements', to: '/post/others', enabled: step3 },
  ];
  const current = steps.reduce((last, step, idx) => (step.enabled ? idx : last), 0);

  return (
    <nav aria-label="Post a role progress" className="mb-6">
      <p className="mb-3 text-xs font-medium text-ink-muted">
        Step {current + 1} of {steps.length}
      </p>
      <ol className="flex items-center gap-2 sm:gap-3">
        {steps.map((step, idx) => {
          const done = step.enabled && idx < current;
          const active = idx === current;
          return (
            <li key={step.label} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <Link
                aria-current={active ? 'step' : undefined}
                aria-disabled={!step.enabled}
                className={`flex min-w-0 items-center gap-2 ${
                  step.enabled ? '' : 'pointer-events-none'
                }`}
                to={step.enabled ? step.to : ''}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active
                      ? 'bg-brand-600 text-white'
                      : done
                      ? 'bg-brand-100 text-brand-700'
                      : 'border border-line bg-white text-ink-muted'
                  }`}
                >
                  {done ? <CheckIcon aria-hidden="true" className="h-4 w-4" /> : idx + 1}
                </span>
                <span
                  className={`hidden truncate text-sm sm:block ${
                    active ? 'font-medium text-ink' : done ? 'text-ink-soft' : 'text-ink-muted'
                  }`}
                >
                  {step.label}
                </span>
              </Link>
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`h-px flex-1 ${idx < current ? 'bg-brand-300' : 'bg-line'}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default PostSteps;
