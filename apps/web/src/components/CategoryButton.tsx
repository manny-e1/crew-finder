import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

function CatagoryButton({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink-soft ring-1 ring-line ring-inset">
      {capitalizeFirstLetter(text)}
    </span>
  );
}

export default CatagoryButton;
