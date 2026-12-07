import { createBrowserRouter } from 'react-router'
import { AppLayout } from '../components/layout/app-layout'
import { NotFoundPage } from '../components/shared/not-found-page'
import { LandingPage } from '../features/landing/landing-page'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
