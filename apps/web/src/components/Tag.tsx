import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Language, Talent } from '../enums/enums';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

export type AddAndRemoveTagType = Language | Talent;

function Tag({
  removeTag,
  text,
  addTag,
}: {
  removeTag?: (tag: AddAndRemoveTagType) => void;
  text: AddAndRemoveTagType;
  addTag?: (tag: AddAndRemoveTagType) => void;
}) {
  const label = capitalizeFirstLetter(text);

  return removeTag ? (
    <button
      aria-label={`Remove ${label}`}
      className="chip chip-active"
      onClick={() => removeTag(text)}
      type="button"
    >
      {label}
      <XMarkIcon aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  ) : (
    <button
      aria-label={`Add ${label}`}
      className="chip"
      onClick={() => addTag!(text)}
      type="button"
    >
      <PlusIcon aria-hidden="true" className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export default Tag;
