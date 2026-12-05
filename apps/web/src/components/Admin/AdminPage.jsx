import { useAtom } from 'jotai';
import { useLocation } from 'react-router-dom';
import { currentUserAtom } from '../../atoms/localStorageAtoms';
import AdminApplicationsList from './AdminApplicationsList';
import AdminPostsList from './AdminPostsList';
import { SideBar } from './AdminSideBar';
import AdminUsersList from './AdminUsersList';
import AdminReportsList from './AdminReportsList';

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
        <div label="Users">
          <AdminUsersList />
        </div>
        <div label="Posts">
          <AdminPostsList />
        </div>
        <div label="Applications">
          <AdminApplicationsList />
        </div>
        <div label="Reports">
          <AdminReportsList />
        </div>
      </SideBar>
    </div>
  );
}

export default AdminPage;
