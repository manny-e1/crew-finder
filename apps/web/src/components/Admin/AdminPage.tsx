import { useAtom } from 'jotai';
import { useLocation } from 'react-router-dom';
import { ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { currentUserAtom } from '../../atoms/localStorageAtoms';
import { Logo } from '../Header';
import AdminApplicationsList from './AdminApplicationsList';
import AdminPostsList from './AdminPostsList';
import { SideBar } from './AdminSideBar';
import AdminUsersList from './AdminUsersList';
import AdminReportsList from './AdminReportsList';
import AdminVerificationsList from './AdminVerificationsList';
import AdminFlaggedPostsList from './AdminFlaggedPostsList';
import { AdminTab } from './AdminSideBar';

function AdminPage() {
  const search = useLocation().search;
  const [, setCurrentUser] = useAtom(currentUserAtom);
  const logout = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
  };
  const tab = new URLSearchParams(search);
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="badge-brand">Admin</span>
          </div>
          <button onClick={logout} className="btn-ghost btn-sm">
            <ArrowRightOnRectangleIcon className="h-4 w-4" />
            Log out
          </button>
        </div>
      </header>
      <SideBar initialTab={tab.get('tab')}>
        <AdminTab label="Users">
          <AdminUsersList />
        </AdminTab>
        <AdminTab label="Posts">
          <AdminPostsList />
        </AdminTab>
        <AdminTab label="Applications">
          <AdminApplicationsList />
        </AdminTab>
        <AdminTab label="Reports">
          <AdminReportsList />
        </AdminTab>
        <AdminTab label="Verifications">
          <AdminVerificationsList />
        </AdminTab>
        <AdminTab label="Flagged posts">
          <AdminFlaggedPostsList />
        </AdminTab>
      </SideBar>
    </div>
  );
}

export default AdminPage;
