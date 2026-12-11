import { ChangeEvent, useState } from 'react';
import { NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import Select, { StylesConfig } from 'react-select';
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import { RegionDropdown } from 'react-country-region-selector';
import { slugify } from '../util/slugify';
import { Gender, Talent } from '../enums/enums';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

const selectStyles: StylesConfig<{ value: Talent; label: string }, true> = {
  control: (base, state) => ({
    ...base,
    minHeight: 42,
    borderRadius: 12,
    borderColor: state.isFocused ? '#1f7a5c' : '#e4e8e5',
    boxShadow: state.isFocused ? '0 0 0 2px #e3f1eb' : 'none',
    fontSize: 14,
    '&:hover': { borderColor: state.isFocused ? '#1f7a5c' : '#8a948f' },
  }),
  placeholder: (base) => ({ ...base, color: '#8a948f' }),
  input: (base) => ({ ...base, 'input:focus': { boxShadow: 'none' } }),
  multiValue: (base) => ({ ...base, borderRadius: 9999, backgroundColor: '#e3f1eb' }),
  multiValueLabel: (base) => ({ ...base, color: '#0b4a37', fontSize: 12, paddingLeft: 8 }),
  multiValueRemove: (base) => ({
    ...base,
    borderRadius: 9999,
    color: '#0b4a37',
    ':hover': { backgroundColor: '#c4e2d5', color: '#08382a' },
  }),
  menu: (base) => ({ ...base, borderRadius: 12, overflow: 'hidden', fontSize: 14 }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? '#eef7f3' : 'white',
    color: '#14211b',
  }),
};

function Homepage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { pathname } = useLocation();

  const options = Object.values(Talent).map((value) => ({
    value,
    label: value.replace(/\w\S*/g, (word) => word[0] + word.slice(1).toLowerCase()),
  }));

  type Options = typeof options[0];

  const items = Object.values(Gender);
  const talents = searchParams.get('talents[in]')?.split(',').filter(Boolean) ?? [];
  const genders = searchParams.get('gender[in]')?.split(',').filter(Boolean) ?? [];
  const region = searchParams.get('region') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const minimumApplications = searchParams.get('applicationCount[gte]');
  const maximumApplications = searchParams.get('applicationCount[lte]');
  const applicationCount =
    minimumApplications === '30' && !maximumApplications
      ? '30+'
      : minimumApplications && maximumApplications
      ? `${minimumApplications}-${maximumApplications}`
      : '';
  const queryString = searchParams.toString();

  const updateFilters = (keys: string[], values: Record<string, string>) => {
    const nextParams = new URLSearchParams(searchParams);
    keys.forEach((key) => nextParams.delete(key));
    nextParams.delete('page');
    Object.entries(values).forEach(([key, value]) => {
      if (value) nextParams.set(key, value);
    });
    setSearchParams(nextParams);
  };

  const [hidden, setHidden] = useState('hidden');

  const applicationRanges = ['0-10', '10-20', '20-30', '30+'];
  const changeApplicationCount = (value: string) =>
    updateFilters(
      ['applicationCount[gte]', 'applicationCount[lte]'],
      value === '30+'
        ? { 'applicationCount[gte]': value.replace('+', '') }
        : {
            'applicationCount[gte]': value.split('-')[0],
            'applicationCount[lte]': value.split('-')[1],
          }
    );

  return (
    <div className="page">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Find your next role</h1>
          <p className="page-subtitle">
            Casting calls and crew jobs from productions near you.
          </p>
        </div>
        <button
          className="btn-secondary self-start lg:hidden"
          onClick={() =>
            hidden === 'hidden' ? setHidden('flex') : setHidden('hidden')
          }
          type="button"
        >
          <AdjustmentsHorizontalIcon aria-hidden="true" className="h-4 w-4" />
          {hidden === 'hidden' ? 'Show filters' : 'Hide filters'}
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <aside className={`card-pad flex-col lg:sticky lg:top-24 lg:flex ${hidden}`}>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="section-title">Filters</h2>
            <button
              className="text-sm font-medium text-brand-600 hover:text-brand-700"
              onClick={() => setSearchParams(new URLSearchParams())}
              type="button"
            >
              Clear all
            </button>
          </div>
          <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label className="field-label" htmlFor="sort">
                Sort by
              </label>
              <select
                className="input"
                id="sort"
                onChange={(event) =>
                  updateFilters(['sort'], { sort: event.target.value })
                }
                value={sort}
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="applications">Most applications</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="catagory">
                Talents
              </label>
              <Select
                inputId="catagory"
                options={options}
                isMulti
                placeholder="Any talent"
                styles={selectStyles}
                value={options.filter((option) =>
                  talents.includes(option.value)
                )}
                onChange={(e) =>
                  updateFilters(
                    ['talents[in]'],
                    {
                      'talents[in]': Array.isArray(e)
                        ? e.map((option: Options) => option.value).join(',')
                        : '',
                    }
                  )
                }
              />
            </div>
            <div>
              <label className="field-label" htmlFor="location">
                Region
              </label>
              <RegionDropdown
                id="location"
                disableWhenEmpty={false}
                countryValueType="short"
                className="input"
                defaultOptionLabel="Any region"
                country="ET"
                value={region}
                onChange={(value) =>
                  updateFilters(['region'], { region: value })
                }
              />
            </div>
            <fieldset>
              <legend className="field-label">Applications so far</legend>
              <div className="flex flex-wrap gap-2">
                {applicationRanges.map((range) => (
                  <label
                    key={range}
                    className={`chip has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300 ${
                      applicationCount === range ? 'chip-active' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name="radio"
                      value={range}
                      checked={applicationCount === range}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        changeApplicationCount(e.target.value)
                      }
                    />
                    {range.replace('-', '–')}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="field-label">Gender</legend>
              <div className="flex flex-wrap gap-2">
                {items.map((item) => (
                  <label
                    key={item}
                    className={`chip has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300 ${
                      genders.includes(item) ? 'chip-active' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={genders.includes(item)}
                      onChange={() => {
                        const nextGenders = new Set(genders);
                        if (nextGenders.has(item)) nextGenders.delete(item);
                        else nextGenders.add(item);
                        updateFilters(
                          ['gender[in]'],
                          { 'gender[in]': [...nextGenders].join(',') }
                        );
                      }}
                    />
                    {capitalizeFirstLetter(item)}
                  </label>
                ))}
              </div>
            </fieldset>
          </form>
        </aside>
        <section className="min-w-0">
          <nav
            aria-label="Feed"
            className="mb-4 inline-flex rounded-full border border-line bg-white p-1"
          >
            {['Recent', 'For You'].map((tab) => (
              <NavLink
                key={tab}
                to={{
                  pathname: slugify(tab),
                  search: queryString ? `?${queryString}` : '',
                }}
                className={({ isActive, isPending }) =>
                  `rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    isActive || (tab === 'Recent' && pathname === '/')
                      ? 'bg-brand-600 text-white'
                      : isPending
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-ink-soft hover:text-ink'
                  }`
                }
              >
                {tab === 'For You' ? 'For you' : tab}
              </NavLink>
            ))}
          </nav>
          <Outlet />
        </section>
      </div>
    </div>
  );
}

export default Homepage;
