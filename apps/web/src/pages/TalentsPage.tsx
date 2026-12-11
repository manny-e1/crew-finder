import { ArrowLeftIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { useAtom } from 'jotai';
import { Link } from 'react-router-dom';
import { MouseEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { talentsAtom } from '../atoms/localStorageAtoms';
import PostSteps from '../components/PostSteps';
import Tag from '../components/Tag';
import { Talent } from '../enums/enums';

function TalentsPage() {
  const navigate = useNavigate();
  const [tags, setTags] = useState<Talent[]>([]);
  const [catagories, setCatagories] = useState([...Object.values(Talent)]);
  const [_, setTalents] = useAtom(talentsAtom);

  const removeTag = (tag: string | Talent) => {
    setTags([...tags.filter((tobeRemoved) => tobeRemoved !== tag)]);
    setCatagories([...catagories, tag as Talent]);
  };

  const addTag = (tag: string | Talent) => {
    setTags([...tags, tag as Talent]);
    setCatagories([...catagories.filter((tobeRemoved) => tobeRemoved !== tag)]);
  };

  const submitHandler = (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    setTalents(tags);
    navigate('/post/others');
  };

  return (
    <div className="page-narrow">
      <PostSteps step1={true} step2={true} />
      <div className="mb-6">
        <h1 className="page-title">Which talents do you need?</h1>
        <p className="page-subtitle">
          Pick every role this job is open to. Talent with these skills will see it first.
        </p>
      </div>
      <div className="card-pad space-y-6">
        <div>
          <p className="field-label">
            Selected talents{tags.length > 0 && ` (${tags.length})`}
          </p>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tags?.map((tag) => (
                <Tag key={tag} text={tag} removeTag={removeTag} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-ink-muted">
              Nothing selected yet. Choose at least one talent below.
            </p>
          )}
        </div>

        <div>
          <p className="field-label">All talents</p>
          <div className="flex flex-wrap gap-2">
            {catagories?.map((catagory) => (
              <Tag key={catagory} text={catagory} addTag={addTag} />
            ))}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-line-soft pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link className="btn-ghost" to="/post/title-description">
            <ArrowLeftIcon aria-hidden="true" className="h-4 w-4" />
            Back
          </Link>
          <button
            type="submit"
            className="btn-primary"
            disabled={tags.length <= 0}
            onClick={submitHandler}
          >
            Continue
            <ArrowRightIcon aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default TalentsPage;
