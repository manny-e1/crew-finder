import {
  useMutation,
  UseMutationResult,
  useQueryClient,
} from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { FormEvent, useState } from 'react';
import { RegionDropdown } from 'react-country-region-selector';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { BeatLoader } from 'react-spinners';
import {
  talentsAtom,
  titleAndDescriptionAtom,
} from '../atoms/localStorageAtoms';
import PostSteps from '../components/PostSteps';
import Tag, { AddAndRemoveTagType } from '../components/Tag';
import {
  createAuditionPost,
  IAuditionPost,
  ICreateAuditionPostParams,
} from '../services/auditionPostService';
import { Gender, Language } from '../enums/enums';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

function OthersPage() {
  const [ageRange, setAgeRange] = useState({
    min: 10,
    max: 80,
  });
  const [endorsementCount, setEndorsementCount] = useState(0);
  const [searchedLang, setSearchedLang] = useState('');
  const [addedLanguages, setAddedLanguages] = useState<Language[]>([]);
  const [languages, setLanguages] = useState<Language[]>([
    ...Object.values(Language),
  ]);
  const [gender, setGender] = useState<Gender[]>([]);
  const [region, setRegion] = useState('');
  const [titleAndDescription] = useAtom(titleAndDescriptionAtom);
  const [talents] = useAtom(talentsAtom);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const removeLanguage = (language: AddAndRemoveTagType) => {
    setAddedLanguages([
      ...addedLanguages.filter((tobeRemoved) => tobeRemoved !== language),
    ]);
    setLanguages([...languages, language as Language]);
  };

  const addLanguage = (language: AddAndRemoveTagType) => {
    setAddedLanguages([...addedLanguages, language as Language]);
    setLanguages([
      ...languages.filter((tobeRemoved) => tobeRemoved !== language),
    ]);
  };

  const onChangeItem = (id: Gender) => {
    let selected = gender;
    let find = selected.indexOf(id);

    if (find > -1) {
      selected.splice(find, 1);
    } else {
      selected.push(id);
    }
    setGender([...selected]);
  };

  const filteredLangs = languages.filter((lang) =>
    lang.toLowerCase().includes(searchedLang.toLowerCase())
  );

  const {
    isPending,
    error,
    mutate,
  }: UseMutationResult<IAuditionPost, Error, ICreateAuditionPostParams> =
    useMutation<IAuditionPost, Error, ICreateAuditionPostParams>(
      { mutationFn: (data) => createAuditionPost(data as Required<ICreateAuditionPostParams>), onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['auditionPosts'] });
          navigate('/?tab=recent');
        } }
    );

  const submitHandler = (e: FormEvent<HTMLElement>) => {
    e.preventDefault();
    const auditionPost = {
      ...titleAndDescription!,
      talents: talents!,
      ageRange,
      endorsementCount,
      languages: addedLanguages,
      gender,
      region,
    };
    mutate(auditionPost);
  };

  return (
    <div className="page-narrow">
      <PostSteps step1 step2 step3 />
      <div className="mb-6">
        <h1 className="page-title">Who are you looking for?</h1>
        <p className="page-subtitle">
          Set the requirements talent should meet to apply for this role.
        </p>
      </div>
      <form className="card-pad divide-y divide-line-soft" onSubmit={submitHandler}>
        <div className="pb-6">
          <label htmlFor="ageRange" className="field-label">
            Age range
          </label>
          <p className="text-sm text-ink-soft">How old should the talent be?</p>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-16 shrink-0 text-sm text-ink-soft">Min age</span>
              <input
                className="flex-grow accent-brand-600"
                type="range"
                name="ageRange"
                id="ageRange"
                min="10"
                max="80"
                list="tickmarks"
                required
                value={ageRange.min}
                onChange={(e) =>
                  setAgeRange({ max: +e.target.value, min: +e.target.value })
                }
              />
              <span className="badge-brand w-12 justify-center">{ageRange.min}</span>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="ageRangeMax" className="w-16 shrink-0 text-sm text-ink-soft">
                Max age
              </label>
              <input
                className="flex-grow accent-brand-600"
                type="range"
                name="ageRange"
                id="ageRangeMax"
                min={ageRange.min}
                max="80"
                list="tickmarks"
                required
                value={ageRange.max}
                onChange={(e) =>
                  setAgeRange({ ...ageRange, max: +e.target.value })
                }
              />
              <span className="badge-brand w-12 justify-center">{ageRange.max}</span>
            </div>
          </div>
        </div>

        <div className="py-6">
          <label htmlFor="endorsementCount" className="field-label">
            Endorsement count
          </label>
          <p className="text-sm text-ink-soft">
            How many endorsements should the talent have?
          </p>
          <div className="mt-4 flex items-center gap-3">
            <input
              className="flex-grow accent-brand-600"
              type="range"
              name="endorsementCount"
              id="endorsementCount"
              min="0"
              max="20"
              required
              value={endorsementCount}
              onChange={(e) => setEndorsementCount(+e.target.value)}
            />
            <span className="badge-brand w-12 justify-center">{endorsementCount}</span>
          </div>
        </div>

        <div className="py-6">
          <label htmlFor="languageSearch" className="field-label">
            Languages
          </label>
          <p className="text-sm text-ink-soft">
            What languages should the talent speak?
          </p>
          <div className="relative mt-4">
            <MagnifyingGlassIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="languageSearch"
              type="text"
              className="input rounded-full pl-10"
              placeholder="Search languages"
              value={searchedLang}
              onChange={(e) => setSearchedLang(e.target.value)}
            />
          </div>
          {addedLanguages.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-ink-muted">Selected languages</p>
              <div className="flex flex-wrap gap-2">
                {addedLanguages?.map((lang) => (
                  <Tag key={lang} text={lang} removeTag={removeLanguage} />
                ))}
              </div>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {filteredLangs?.map((lang) => (
              <Tag key={lang} text={lang} addTag={addLanguage} />
            ))}
            {filteredLangs.length === 0 && (
              <p className="text-sm text-ink-muted">No languages match your search.</p>
            )}
          </div>
        </div>

        <fieldset aria-label="Gender" className="py-6">
          <div className="field-label">Gender</div>
          <p className="text-sm text-ink-soft">
            Which gender is qualified for this role?
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.values(Gender).map((item) => (
              <label
                key={item}
                className={`chip has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300 ${
                  gender.includes(item) ? 'chip-active' : ''
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={gender.includes(item)}
                  onChange={() => onChangeItem(item)}
                />
                {item
                  .toLowerCase()
                  .replace(/(?:^|\s)\S/g, (char) => char.toUpperCase())}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="py-6">
          <label htmlFor="region" className="field-label">
            Region
          </label>
          <p className="mb-4 text-sm text-ink-soft">
            Where should the talent be located?
          </p>
          <RegionDropdown
            id="region"
            disableWhenEmpty={false}
            countryValueType="short"
            className="input"
            country="ET"
            value={region}
            onChange={(val) => setRegion(val)}
          />
        </div>

        {error?.message && (
          <div className="pt-6">
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error.message}
            </p>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link className="btn-ghost" to="/post/talents">
            <ArrowLeftIcon aria-hidden="true" className="h-4 w-4" />
            Back
          </Link>
          <button
            type="submit"
            className="btn-primary min-w-40"
            disabled={
              gender.length <= 0 ||
              region === '' ||
              addedLanguages.length <= 0 ||
              isPending
            }
          >
            {isPending ? <BeatLoader size={8} color="white" /> : 'Publish role'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default OthersPage;
