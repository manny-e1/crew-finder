import type { QueryClient } from '@tanstack/react-query';
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import Authenticated from '../components/Authenticated';

const ProjectsPage = lazy(() => import('../pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('../pages/ProjectDetailPage'));

export default (_queryClient: QueryClient): RouteObject[] => [
  { path: '/projects', element: <Authenticated Component={ProjectsPage} /> },
  { path: '/projects/:id', element: <Authenticated Component={ProjectDetailPage} /> },
];
