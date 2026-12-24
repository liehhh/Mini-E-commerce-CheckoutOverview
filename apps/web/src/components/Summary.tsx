import type { ReactNode } from 'react';
import { formatCents } from '../format.ts';
import styles from './Summary.module.css';

interface Props {
  // Always calculated by the API. A quote and a saved order both fit.
  totals: { subtotalCents: number; shippingCents: number; totalCents: number };
  isUpdating?: boolean;
  // Shown between the heading and the totals.
  items?: ReactNode;
  // Shown below the totals.
  children?: ReactNode;
}

export function Summary({ totals, isUpdating, items, children }: Props) {
  return (
    <section
      className={
        isUpdating ? `${styles.summary} ${styles.updating}` : styles.summary
      }
      aria-labelledby="summary-title"
    >
      <div className={styles.heading}>
        <h2 id="summary-title">Summary</h2>
        {isUpdating && <p id="summary-updating">Updating…</p>}
      </div>
      {items}
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd>{formatCents(totals.subtotalCents)}</dd>
        </div>
        <div>
          <dt>Shipping</dt>
          <dd>
            {totals.shippingCents === 0
              ? 'Free'
              : formatCents(totals.shippingCents)}
          </dd>
        </div>
        <div className={styles.total}>
          <dt>Total</dt>
          <dd>{formatCents(totals.totalCents)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
