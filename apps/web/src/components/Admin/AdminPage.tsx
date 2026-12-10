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
      <button onClick={logout}>Logout</button>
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
