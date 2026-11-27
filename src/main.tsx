import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { routes } from '@/app/routes';
import { StorageProvider } from '@/app/storage/StorageProvider';
import { ToastProvider } from '@/components/ui';
import '@/styles/global.scss';

const router = createBrowserRouter(routes);

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

createRoot(container).render(
  <StrictMode>
    <StorageProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </StorageProvider>
  </StrictMode>,
);
