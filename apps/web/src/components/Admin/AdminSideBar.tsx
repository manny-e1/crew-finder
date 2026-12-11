import { useState, useEffect, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { slugify } from '../../util/slugify';
import { useLocation, useNavigate } from 'react-router-dom';

export function AdminTab({ children }: { label: string; children: ReactNode }) {
  return <>{children}</>;
}

type AdminTabElement = ReactElement<{ label: string; children: ReactNode }>;

const SideBar = ({ children, initialTab }: { children: AdminTabElement[]; initialTab: string | null }) => {
  const [activeTab, setActiveTab] = useState(initialTab || slugify(children[0].props.label));
  const navigate = useNavigate();
  const location = useLocation();

  const handleClick = (e: MouseEvent<HTMLLIElement>, newActiveTab: string) => {
    e.preventDefault();
    setActiveTab(slugify(newActiveTab));
  };

  useEffect(() => {
    navigate(`${location.pathname}?tab=${activeTab}`, { replace: true });
  }, [activeTab, location.pathname, navigate]);

  return (
    <div className="flex flex-col md:flex-row">
      <nav className="shrink-0 border-b border-line bg-white md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:w-60 md:border-r md:border-b-0">
        <p className="hidden px-6 pt-6 pb-2 text-xs font-medium uppercase tracking-wide text-ink-muted md:block">
          Manage
        </p>
        <ul className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:overflow-visible md:py-0">
          {children.map((tab) => {
            const label = tab.props.label;
            return (
              <li
                className={`shrink-0 cursor-pointer rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  slugify(label) === activeTab
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-soft hover:bg-canvas hover:text-ink'
                }`}
                onClick={(e) => handleClick(e, label)}
                key={label}
              >
                <p>{label}</p>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="min-w-0 flex-1">
        {children.map((one) => {
          if (slugify(one.props.label) === activeTab)
            return (
              <div key={one.props.label} className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8">
                {one.props.children}
              </div>
            );
        return null;
        })}
      </div>
    </div>
  );
};

export { SideBar };
