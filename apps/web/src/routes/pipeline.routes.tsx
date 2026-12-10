import type { QueryClient } from '@tanstack/react-query';
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import Authenticated from '../components/Authenticated';

const PipelineBoardPage = lazy(() => import('../pages/PipelineBoardPage'));

export default (_queryClient: QueryClient): RouteObject[] => [
  {
    path: '/auditions/:id/pipeline',
    element: <Authenticated Component={PipelineBoardPage} />,
  },
];
