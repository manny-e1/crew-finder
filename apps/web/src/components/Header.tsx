import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  UserIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useAtom } from 'jotai';
import { ComponentProps, ComponentType, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import { Role } from '../enums/enums';

function SearchDropdownRow({
  type,
  description,
  to,
  icon: Icon,
}: {
  type: string;
  description: string;
  to: string;
  icon: ComponentType<ComponentProps<'svg'>>;
}) {
  return (
    <Link className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-canvas" to={to}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="h-4 w-4" />
      </span>
      <span>
        <span className="block text-sm font-medium text-ink">{type}</span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </Link>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-semibold text-white">
        cf
      </span>
      <span className="text-base font-semibold tracking-tight text-ink">Crew Finder</span>
    </Link>
  );
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-soft hover:bg-canvas hover:text-ink'
  }`;

function Header() {
  const [searchInput, setSearchInput] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useAtom(currentUserAtom);

  const logoutHandler = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
  };

  const searchQuery = new URLSearchParams({ search: searchInput }).toString();

  const links = currentUser
    ? [
        { to: '/', label: 'Auditions', end: true },
        ...(currentUser.role === Role.proDirector
          ? [
              { to: '/projects', label: 'Projects' },
              { to: '/post/title-description', label: 'Post a role' },
            ]
          : []),
        ...(currentUser.role === Role.applicant
          ? [{ to: '/applications/mine', label: 'Applications' }]
          : []),
        { to: '/messages', label: 'Messages' },
      ]
    : [];

  return (
    <header className="sticky top-0 z-50 border-b border-line-soft bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 md:px-6">
        <Logo />

        {currentUser && (
          <div className="relative hidden flex-1 justify-center lg:flex">
            <label className="flex w-full max-w-sm items-center gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-sm focus-within:border-brand-500 focus-within:bg-white">
              <MagnifyingGlassIcon className="h-4 w-4 text-ink-muted" />
              <input
                className="w-full border-none bg-transparent p-0 text-sm text-ink placeholder:text-ink-muted focus:ring-0"
                value={searchInput}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
                onChange={(e) => setSearchInput(e.target.value)}
                type="text"
                name="search"
                placeholder="Search roles, talents or regions"
              />
            </label>
            {searchOpen && (
              <div className="absolute top-12 w-full max-w-sm rounded-2xl border border-line bg-white p-2 shadow-lg">
                <SearchDropdownRow
                  type="Talents"
                  description={searchInput ? `People matching "${searchInput}"` : 'Browse actors and crew'}
                  to={`/users?${searchQuery}`}
                  icon={UserIcon}
                />
                <SearchDropdownRow
                  type="Auditions"
                  description={searchInput ? `Roles matching "${searchInput}"` : 'Browse open roles'}
                  to={`/auditionposts?${searchQuery}`}
                  icon={DocumentTextIcon}
                />
              </div>
            )}
          </div>
        )}

        <div className="ml-auto flex items-center gap-1">
          {currentUser ? (
            <>
              <nav className="hidden items-center gap-1 md:flex">
                {links.map((link) => (
                  <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                    {link.label}
                  </NavLink>
                ))}
              </nav>
              <Link
                to={`/profile/${currentUser.id}`}
                aria-label="Your profile"
                className="avatar ml-2 h-9 w-9 text-xs ring-2 ring-transparent hover:ring-brand-200"
              >
                {currentUser.fullName ? (
                  currentUser.fullName.charAt(0).toUpperCase()
                ) : (
                  <UserIcon className="h-4 w-4" />
                )}
              </Link>
              <button
                onClick={logoutHandler}
                aria-label="Log out"
                title="Log out"
                className="hidden h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink md:flex"
              >
                <ArrowRightStartOnRectangleIcon className="h-5 w-5" />
              </button>
              <button
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Menu"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-canvas md:hidden"
              >
                {menuOpen ? <XMarkIcon className="h-5 w-5" /> : <Bars3Icon className="h-5 w-5" />}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Sign in
              </Link>
              <Link to="/signup" className="btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {currentUser && menuOpen && (
        <nav className="flex flex-col gap-1 border-t border-line-soft px-4 py-3 md:hidden">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={navClass}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          <button onClick={logoutHandler} className="rounded-full px-3.5 py-2 text-left text-sm font-medium text-ink-soft hover:bg-canvas">
            Log out
          </button>
        </nav>
      )}
    </header>
  );
}

export default Header;
