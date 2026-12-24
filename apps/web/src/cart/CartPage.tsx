import { Link, useNavigate } from 'react-router';
import { useCheckout } from '../checkout/checkout-context.ts';
import button from '../components/button.module.css';
import { Message } from '../components/Message.tsx';
import page from '../components/page.module.css';
import { PageHeading } from '../components/PageHeading.tsx';
import { Summary } from '../components/Summary.tsx';
import { useCart } from './cart-context.ts';
import { CartLine } from './CartLine.tsx';
import styles from './CartPage.module.css';
import { QuoteError } from './QuoteError.tsx';
import { useQuote } from './use-quote.ts';

export function CartPage() {
  const { items, notice } = useCart();
  const { attempt } = useCheckout();
  const quote = useQuote();
  const navigate = useNavigate();
  const canCheckout = !quote.isFetching && quote.data?.canCheckout;

  return (
    <>
      <title>Cart | Stillroom</title>
      {notice && <p className={page.notice}>{notice}</p>}
      {attempt?.status === 'unknown' && (
        <p className={page.notice}>
          We could not confirm your last order, so it may already be placed.
          Changing this cart does not change that order.{' '}
          <Link to="/checkout">Finish your last order</Link>
        </p>
      )}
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
        <QuoteError onRetry={() => void quote.refetch()} />
      ) : quote.data ? (
        <>
          <PageHeading>Cart</PageHeading>
          <div className={page.columns}>
            <ul className={quote.isFetching ? styles.updating : undefined}>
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
            <Summary totals={quote.data} isUpdating={quote.isFetching}>
              {/* Stays focusable when blocked, so keyboard users can reach it
                  and hear the reason. */}
              <button
                className={`${button.primary} ${styles.checkout}`}
                aria-disabled={!canCheckout}
                aria-describedby="summary-updating checkout-problem"
                onClick={() => {
                  if (canCheckout) {
                    void navigate('/checkout');
                  }
                }}
              >
                Checkout
              </button>
              {!quote.isFetching && !quote.data.canCheckout && (
                <p id="checkout-problem" className={styles.checkoutProblem}>
                  Some products do not have enough stock. Fix them in your cart
                  to continue.
                </p>
              )}
            </Summary>
          </div>
        </>
      ) : (
        <p role="status">Loading your cart…</p>
      )}
    </>
  );
}
