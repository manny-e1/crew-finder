import { useState, useEffect, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { slugify } from '../../util/slugify';
import { useLocation, useNavigate } from 'react-router-dom';

export function AdminTab({ children }: { label: string; children: ReactNode }) {
  return <>{children}</>;
}

type AdminTabElement = ReactElement<{ label: string; children: ReactNode }>;

const SideBar = ({ children, initialTab }: { children: AdminTabElement[]; initialTab: string | null }) => {
  const [activeTab, setActiveTab] = useState(children[0].props.label);
  //   const router = useRouter();
  const navigate = useNavigate();
  const location = useLocation();

  const handleClick = (e: MouseEvent<HTMLLIElement>, newActiveTab: string) => {
    e.preventDefault();
    setActiveTab(slugify(newActiveTab));
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, []);

  useEffect(() => {
    navigate(`${location.pathname}?tab=${slugify(activeTab)}`, { replace: true });
  }, [activeTab, location.pathname, navigate]);

  return (
    <div className="flex">
      <div className="bg-blue-600 w-1/5 flex-none h-screen  text-white">
        <ul className="pt-10 m-0  space-y-10">
          {children.map((tab) => {
            const label = tab.props.label;
            return (
              <li
                className={
                  slugify(label) === activeTab
                    ? 'py-3 px-5 my-0 mx-2 font-bold border-r-2 border-gray-100 relative hover:bg-black hover:text-white'
                    : 'py-3 px-5 my-0 mx-2 cursor-pointer transition duration-200 hover:bg-black hover:text-white'
                }
                onClick={(e) => handleClick(e, label)}
                key={label}
              >
                <p>{label}</p>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="">
        {children.map((one) => {
          if (slugify(one.props.label) === activeTab)
            return (
              <div key={one.props.label} className={'py-2 px-3'}>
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
