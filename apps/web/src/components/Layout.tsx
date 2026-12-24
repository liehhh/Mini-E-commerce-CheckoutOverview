import { useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useCart } from '../cart/cart-context.ts';
import styles from './Layout.module.css';

export function Layout() {
  const { items } = useCart();
  const location = useLocation();
  const [firstLocation] = useState(location);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <a className={styles.skipLink} href="#content">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link className={styles.logo} to="/">
            Stillroom
          </Link>
          <Link className={styles.cartLink} to="/cart">
            Cart
            <span className={styles.count}>{count}</span>
            <span className="visually-hidden">
              {count === 1 ? 'item' : 'items'}
            </span>
          </Link>
        </div>
      </header>
      <main className={styles.main} id="content" tabIndex={-1}>
        {/* Tells PageHeading whether to take focus. */}
        <Outlet context={location !== firstLocation} />
      </main>
      <ScrollRestoration />
    </>
  );
}
