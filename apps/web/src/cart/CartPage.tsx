import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { fetchQuote } from '../api.ts';
import button from '../components/button.module.css';
import { Message } from '../components/Message.tsx';
import { formatCents } from '../format.ts';
import { useCart } from './cart-context.ts';
import { CartLine } from './CartLine.tsx';
import styles from './CartPage.module.css';

export function CartPage() {
  const { items, notice, removeUnavailable } = useCart();
  const quote = useQuery({
    // A changed cart is a new query, so an old answer never replaces a newer one.
    queryKey: ['quote', items],
    queryFn: ({ signal }) => fetchQuote(items, signal),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  });

  const unavailableIds = quote.data?.unavailableProductIds;
  useEffect(() => {
    if (unavailableIds?.length) {
      removeUnavailable(unavailableIds);
    }
  }, [unavailableIds, removeUnavailable]);

  return (
    <>
      <title>Cart | Stillroom</title>
      {notice && <p className={styles.notice}>{notice}</p>}
      {items.length === 0 ? (
        <Message
          title="Your cart is empty"
          text="Products you add will be kept here, even if you close the page."
          action={
            <Link className={button.button} to="/">
              See all products
            </Link>
          }
        />
      ) : quote.isError ? (
        <Message
          role="alert"
          title="We could not load your cart"
          text="Your products are saved, but we cannot get current prices. Please try again in a moment."
          action={
            <button
              className={button.button}
              onClick={() => void quote.refetch()}
            >
              Try again
            </button>
          }
        />
      ) : quote.data ? (
        <>
          <h1>Cart</h1>
          <div
            className={
              quote.isFetching
                ? `${styles.content} ${styles.updating}`
                : styles.content
            }
          >
            <ul>
              {quote.data.lines.map((line) => {
                // While a new quote loads, the old one can hold removed products.
                const item = items.find((i) => i.productId === line.productId);
                return (
                  item && (
                    <CartLine
                      key={line.productId}
                      line={line}
                      quantity={item.quantity}
                    />
                  )
                );
              })}
            </ul>
            <section className={styles.summary} aria-labelledby="summary-title">
              <div className={styles.summaryHeading}>
                <h2 id="summary-title">Summary</h2>
                {quote.isFetching && <p>Updating…</p>}
              </div>
              <dl>
                <div>
                  <dt>Subtotal</dt>
                  <dd className={styles.amount}>
                    {formatCents(quote.data.subtotalCents)}
                  </dd>
                </div>
                <div>
                  <dt>Shipping</dt>
                  <dd className={styles.amount}>
                    {quote.data.shippingCents === 0
                      ? 'Free'
                      : formatCents(quote.data.shippingCents)}
                  </dd>
                </div>
                <div className={styles.total}>
                  <dt>Total</dt>
                  <dd className={styles.amount}>
                    {formatCents(quote.data.totalCents)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </>
      ) : (
        <p role="status">Loading your cart…</p>
      )}
    </>
  );
}
