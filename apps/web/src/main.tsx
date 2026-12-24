import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { CartPage } from './cart/CartPage.tsx';
import { CartProvider } from './cart/CartProvider.tsx';
import { CatalogPage } from './catalog/CatalogPage.tsx';
import { Layout } from './components/Layout.tsx';
import './global.css';
import { NotFoundPage } from './NotFoundPage.tsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry once, then show the error quickly.
      retry: 1,
      // When offline, fail with a retry button instead of waiting silently.
      networkMode: 'always',
    },
  },
});

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <CatalogPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </QueryClientProvider>
  </StrictMode>,
);
