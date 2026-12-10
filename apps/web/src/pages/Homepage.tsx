import { ChangeEvent, useState } from 'react';
import { NavLink, Outlet, useSearchParams } from 'react-router-dom';
import Select from 'react-select';
import { RegionDropdown } from 'react-country-region-selector';
import { slugify } from '../util/slugify';
import { Gender, Talent } from '../enums/enums';

function Homepage() {
  const [searchParams, setSearchParams] = useSearchParams();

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

  return (
    <div>
      <main className="mx-auto h-screen max-w-7xl">
        <section
          className="cursor-pointer text-center text-xl lg:hidden"
          onClick={(e) =>
            hidden === 'hidden' ? setHidden('flex') : setHidden('hidden')
          }
        >
          Filters
        </section>
        <div className="mt-8 flex flex-wrap lg:space-x-6">
          <section
            className={
              'mb-5 h-full w-full pt-5 md:rounded-2xl lg:w-2/6 ' +
              hidden +
              ' bg-white px-5 lg:inline-block lg:justify-end '
            }
          >
            <h2 className="hidden justify-center text-3xl lg:flex">Filters</h2>
            <form className="flex w-full justify-center">
              <div className="space-y-6 py-10">
                <div>
                  <label
                    className="block text-sm font-medium text-gray-700"
                    htmlFor="sort"
                  >
                    Sort by
                  </label>
                  <select
                    className="mt-1 w-full rounded border-gray-300 lg:w-64"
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
                  <label
                    htmlFor="catagory"
                    className="text sm block font-medium text-gray-700"
                  >
                    Catagory
                  </label>
                  <div className="mt-1">
                    <Select
                      options={options}
                      className="w-full lg:w-64"
                      isMulti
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
                </div>

                <div>
                  <label
                    htmlFor="location"
                    className="text sm block font-medium text-gray-700"
                  >
                    Location
                  </label>
                  <div className="mt-1">
                    <RegionDropdown
                      disableWhenEmpty={false}
                      countryValueType="short"
                      className='block appearance-none lg:w-64 w-full bg-gray-200 border border-gray-200 text-gray-700 py-3 px-4 pr-8 rounded leading-tight focus:outline-none focus:bg-white focus:border-gray-500"'
                      country="ET"
                      value={region}
                      onChange={(value) =>
                        updateFilters(['region'], { region: value })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="application-count"
                    className="text sm block font-medium text-gray-700"
                  >
                    Application Count
                  </label>
                  <div className="mt-1 flex lg:inline-block">
                    <div>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio"
                          name="radio"
                          value="0-10"
                          checked={applicationCount === '0-10'}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            updateFilters(
                              ['applicationCount[gte]', 'applicationCount[lte]'],
                              {
                                'applicationCount[gte]': e.target.value.split('-')[0],
                                'applicationCount[lte]': e.target.value.split('-')[1],
                              }
                            )
                          }
                        />
                        <p className="mx-2">0 - 10</p>
                      </label>
                    </div>
                    <div>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio"
                          name="radio"
                          value="10-20"
                          checked={applicationCount === '10-20'}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            updateFilters(
                              ['applicationCount[gte]', 'applicationCount[lte]'],
                              {
                                'applicationCount[gte]': e.target.value.split('-')[0],
                                'applicationCount[lte]': e.target.value.split('-')[1],
                              }
                            )
                          }
                        />
                        <p className="mx-2">10 - 20</p>
                      </label>
                    </div>
                    <div>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio"
                          name="radio"
                          value="20-30"
                          checked={applicationCount === '20-30'}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            updateFilters(
                              ['applicationCount[gte]', 'applicationCount[lte]'],
                              {
                                'applicationCount[gte]': e.target.value.split('-')[0],
                                'applicationCount[lte]': e.target.value.split('-')[1],
                              }
                            )
                          }
                        />
                        <p className="mx-2">20 - 30</p>
                      </label>
                    </div>
                    <div>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio"
                          name="radio"
                          value="30+"
                          checked={applicationCount === '30+'}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            updateFilters(
                              ['applicationCount[gte]', 'applicationCount[lte]'],
                              { 'applicationCount[gte]': e.target.value.replace('+', '') }
                            )
                          }
                        />
                        <p className="mx-2">30+</p>
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="gender"
                    className="text sm block font-medium text-gray-700"
                  >
                    Gender
                  </label>
                  <div className="mt-1 flex lg:inline-block">
                    {items.map((item) => (
                      <div key={item}>
                        <label className="inline-flex items-center">
                          <input
                            type="checkbox"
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
                          <p className="mx-2">{item}</p>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  className="text-sm text-indigo-600 underline"
                  onClick={() => setSearchParams(new URLSearchParams())}
                  type="button"
                >
                  Clear filters
                </button>
              </div>
            </form>
          </section>
          <section className="w-full bg-white pt-5 md:mx-2  md:rounded-2xl lg:w-3/6">
            <ul className="flex justify-center gap-8">
              {['Recent', 'For You'].map((tab) => (
                <li key={tab}>
                  <NavLink
                    to={{
                      pathname: slugify(tab),
                      search: queryString ? `?${queryString}` : '',
                    }}
                    className={({ isActive, isPending }) =>
                      ` px-5 ${
                        isActive
                          ? 'border-b-2 border-blue-500 pb-1 font-bold text-blue-500'
                          : isPending
                          ? 'border-b-2 border-blue-200 '
                          : ''
                      }`
                    }
                  >
                    {tab}
                  </NavLink>
                </li>
              ))}
            </ul>
            <Outlet />
          </section>
          <section className="hidden w-1/6 lg:flex "></section>
        </div>
      </main>
    </div>
  );
}

export default Homepage;
