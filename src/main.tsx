import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { requestPersistentStorage } from '@/app/pwa/persist-storage';
import { UpdatePrompt } from '@/app/pwa/UpdatePrompt';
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
        <UpdatePrompt />
      </ToastProvider>
    </StorageProvider>
  </StrictMode>,
);

// Protège les données locales contre un effacement automatique par le navigateur.
void requestPersistentStorage();
