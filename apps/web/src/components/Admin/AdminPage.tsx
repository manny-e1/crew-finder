import { useAtom } from 'jotai';
import { useLocation } from 'react-router-dom';
import { currentUserAtom } from '../../atoms/localStorageAtoms';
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
    <div>
      <header className="flex items-center justify-between border-b bg-white px-6 py-3">
        <span className="text-lg font-semibold">Crew Finder admin</span>
        <button onClick={logout} className="text-sm text-red-500 hover:text-red-700">
          Logout
        </button>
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
