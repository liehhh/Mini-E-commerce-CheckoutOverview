import { Link } from 'react-router';
import button from '../components/button.module.css';
import { Message } from '../components/Message.tsx';
import page from '../components/page.module.css';
import { Summary } from '../components/Summary.tsx';
import { useCart } from './cart-context.ts';
import { CartLine } from './CartLine.tsx';
import styles from './CartPage.module.css';
import { QuoteError } from './QuoteError.tsx';
import { useQuote } from './use-quote.ts';

export function CartPage() {
  const { items, notice } = useCart();
  const quote = useQuote();

  return (
    <>
      <title>Cart | Stillroom</title>
      {notice && <p className={page.notice}>{notice}</p>}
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
          <h1>Cart</h1>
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
            <Summary totals={quote.data} isUpdating={quote.isFetching} />
          </div>
        </>
      ) : (
        <p role="status">Loading your cart…</p>
      )}
    </>
  );
}
