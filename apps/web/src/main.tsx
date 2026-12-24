import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
// This version supports flushSync, which the checkout page needs.
import { RouterProvider } from 'react-router/dom';
import { ApiError } from './api.ts';
import { CartPage } from './cart/CartPage.tsx';
import { CartProvider } from './cart/CartProvider.tsx';
import { CatalogPage } from './catalog/CatalogPage.tsx';
import { CheckoutPage } from './checkout/CheckoutPage.tsx';
import { CheckoutProvider } from './checkout/CheckoutProvider.tsx';
import { Layout } from './components/Layout.tsx';
import './global.css';
import { NotFoundPage } from './NotFoundPage.tsx';
import { OrderPage } from './orders/OrderPage.tsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry once, then show the error quickly. A refusal would not change.
      retry: (failures, error) => failures < 1 && !(error instanceof ApiError),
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
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/orders/:id', element: <OrderPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <CheckoutProvider>
          <RouterProvider router={router} />
        </CheckoutProvider>
      </CartProvider>
    </QueryClientProvider>
  </StrictMode>,
);
