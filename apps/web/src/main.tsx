import ReactDOM from 'react-dom/client';
import './index.css';
import { lazy, StrictMode, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Authenticated from './components/Authenticated';
import Homepage from './pages/Homepage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminRole from './components/AdminRole';
import pipelineRoutes from './routes/pipeline.routes';
import sharingRoutes from './routes/sharing.routes';
import mediaRoutes from './routes/media.routes';
import trustRoutes from './routes/trust.routes';
import projectsRoutes from './routes/projects.routes';

const Apply = lazy(() => import('./pages/Apply'));
const AuditionPostDetailPage = lazy(() => import('./pages/AuditionPostDetailPage'));
const Login = lazy(() => import('./pages/Login'));
const Profile = lazy(() => import('./pages/Profile'));
const Signup = lazy(() => import('./pages/Signup'));
const UserSearchPage = lazy(() => import('./pages/UserSearchPage'));
const TitleAndDescriptionPage = lazy(() => import('./pages/TitleAndDescriptionPage'));
const TalentsPage = lazy(() => import('./pages/TalentsPage'));
const OthersPage = lazy(() => import('./pages/OthersPage'));
const AuditionPostSearchPage = lazy(() => import('./pages/AuditionPostSearchPage'));
const RecentPostsPage = lazy(() => import('./pages/RecentPostsPage'));
const PersonalizedPostsPage = lazy(() => import('./pages/PersonalizedPostsPage'));
const ConfirmEmail = lazy(() => import('./pages/ConfirmEmail'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const MyApplicationsPage = lazy(() => import('./pages/MyApplicationsPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));
const AdminPage = lazy(() => import('./components/Admin/AdminPage'));

const element: HTMLElement = document.getElementById('root') as HTMLElement;

const router = (queryClient: QueryClient) =>
  createBrowserRouter([
    {
      path: '/',
      element: <Authenticated Component={Homepage} />,
      children: [
        {
          children: [
            { index: true, element: <RecentPostsPage /> },
            {
              path: '/recent',
              element: <RecentPostsPage />,
            },
            {
              path: '/for-you',
              loader: async () => {
                const { loader } = await import('./pages/PersonalizedPostsPage');
                return loader(queryClient)();
              },
              element: <PersonalizedPostsPage />,
            },
          ],
        },
      ],
    },
    {
      path: '/post/title-description',
      element: <Authenticated Component={TitleAndDescriptionPage} />,
    },
    {
      path: '/post/talents',
      element: <Authenticated Component={TalentsPage} />,
    },
    {
      path: '/post/others',
      element: <Authenticated Component={OthersPage} />,
    },
    {
      path: '/auditions/:id',
      element: <Authenticated Component={AuditionPostDetailPage} />,
      loader: async (args) => {
        const { loader } = await import('./pages/AuditionPostDetailPage');
        return loader(queryClient)(args);
      },
    },
    {
      path: '/auditions/:id/apply',
      element: <Authenticated Component={Apply} />,
    },
    {
      path: '/applications/mine',
      element: <Authenticated Component={MyApplicationsPage} />,
    },
    {
      path: '/messages',
      element: <Authenticated Component={ChatPage} />,
    },
    {
      path: '/admin',
      element: <AdminRole Component={AdminPage} />,
    },
    {
      path: '/profile/:id',
      element: <Authenticated Component={Profile} />,
    },
    {
      path: '/users',
      element: <Authenticated Component={UserSearchPage} />,
    },
    {
      path: '/auditionposts',
      element: <Authenticated Component={AuditionPostSearchPage} />,
    },
    {
      path: '/login',
      element: <Login />,
    },
    {
      path: '/signup',
      element: <Signup />,
    },
    {
      path: '/confirm-email/:token',
      element: <ConfirmEmail />,
    },
    {
      path: '/reset-password/:token',
      element: <ResetPassword />,
    },
    ...pipelineRoutes(queryClient),
    ...sharingRoutes(queryClient),
    ...mediaRoutes(queryClient),
    ...trustRoutes(queryClient),
    ...projectsRoutes(queryClient),
  ]);

const root = ReactDOM.createRoot(element);
const queryClient = new QueryClient();
const dataRouter = router(queryClient);
root.render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<div role="status">Loading page…</div>}>
        <RouterProvider router={dataRouter} />
      </Suspense>
    </QueryClientProvider>
  </StrictMode>
);

{
  /* <Routes>
        <Route path="/squares" element={<Squares />} />
        <Route path="/" element={<Authenticated Component={Homepage} />}>
          <Route path="/recent" element={<RecentPostsPage />} />
          <Route path="/for-you" element={<Personalized />} />
        </Route>

        <Route
          path="/post/title-description"
          element={<Authenticated Component={TitleAndDescriptionPage} />}
        />
        <Route
          path="/post/talents"
          element={<Authenticated Component={TalentsPage} />}
        />
        <Route
          path="/post/others"
          element={<Authenticated Component={OthersPage} />}
        />
        <Route
          path="/auditions/:id"
          element={<Authenticated Component={AuditionPostDetailPage} />}
          loader={auditionPostDetailLoader(queryClient.current)}
        />
        <Route
          path="/auditions/:id/apply"
          element={<Authenticated Component={Apply} />}
        />
        <Route
          path="/profile/:id"
          element={<Authenticated Component={Profile} />}
        />
        <Route
          path="/users"
          element={<Authenticated Component={UserSearchPage} />}
        />
        <Route
          path="/auditionposts"
          element={<Authenticated Component={AuditionPostSearchPage} />}
        /> */
}
{
  /* <Route path="/checkbox" element={<Checkbox />} /> */
}
{
  /* 
        <Route path="/hh" element={<Authenticated Component={HH} />} />


        <Route
          path="/admin"
          element={<AdminRole Component={AdminUsersList} />}
        />
        <Route
          path="/admin/posts"
          element={<AdminRole Component={AdminPostsList} />}
        />
        <Route
          path="/admin/applications"
          element={<AdminRole Component={AdminApplicationsList} />}
        />
        <Route
          path="/adminpage"
          element={<AdminRole Component={AdminPage} />}
        />
        <Route path="/mark" element={<Mark />} />
        <Route path="/chat" element={<ChatPage />} />*/
}

{
  /* <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Routes> */
}
