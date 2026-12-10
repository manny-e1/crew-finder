import { lazy } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import type { RouteObject } from 'react-router-dom';

const PublicAuditionPage = lazy(() => import('../pages/PublicAuditionPage'));
const PublicTalentPage = lazy(() => import('../pages/PublicTalentPage'));

export default (queryClient: QueryClient): RouteObject[] => [
  { path: '/public/auditions/:id', element: <PublicAuditionPage /> },
  { path: '/public/talents/:id', element: <PublicTalentPage /> },
];
