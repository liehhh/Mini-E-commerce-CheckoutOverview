import type { Order } from '@mini-checkout/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { ApiError, fetchOrder } from '../api.ts';
import button from '../components/button.module.css';
import { ItemList } from '../components/ItemList.tsx';
import { Message } from '../components/Message.tsx';
import page from '../components/page.module.css';
import { PageHeading } from '../components/PageHeading.tsx';
import { Summary } from '../components/Summary.tsx';
import { formatDate } from '../format.ts';
import { CancelOrder } from './CancelOrder.tsx';
import styles from './OrderPage.module.css';

// The API answers 400 when the address does not hold a valid order ID.
function isNotFound(error: Error | null) {
  return error instanceof ApiError && [400, 404].includes(error.status);
}

export function OrderPage() {
  const { id = '' } = useParams();
  const order = useQuery({
    queryKey: ['order', id],
    queryFn: ({ signal }) => fetchOrder(id, signal),
  });

  if (order.data) {
    return <OrderDetails order={order.data} />;
  }
  if (isNotFound(order.error)) {
    return (
      <>
        <title>Order not found | Stillroom</title>
        <Message
          title="Order not found"
          text="We could not find this order. Please check that the address is complete."
          action={
            <Link className={button.button} to="/">
              See all products
            </Link>
          }
        />
      </>
    );
  }
  return (
    <>
      <title>Your order | Stillroom</title>
      {order.isError ? (
        <Message
          role="alert"
          title="We could not load your order"
          text="Your order has not changed. Please try again in a moment."
          action={
            <button
              className={button.button}
              onClick={() => void order.refetch()}
            >
              Try again
            </button>
          }
        />
      ) : (
        <p role="status">Loading your order…</p>
      )}
    </>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const isCancelled = order.status === 'cancelled';
  const heading = isCancelled ? 'Order cancelled' : 'Order placed';

  return (
    <>
      <title>{`${heading} | Stillroom`}</title>
      <PageHeading>{heading}</PageHeading>
      <p className={styles.intro}>
        {isCancelled
          ? 'This order is cancelled and its products are back in stock.'
          : 'Thank you. Save the address of this page to see your order again.'}
      </p>
      <div className={page.columns}>
        <div>
          <ItemList
            items={order.items.map((item) => ({
              ...item,
              name: item.productName,
            }))}
          />
          <dl className={styles.details}>
            <div>
              <dt>Status</dt>
              <dd>{isCancelled ? 'Cancelled' : 'Placed'}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(order.createdAt)}</dd>
            </div>
            <div>
              <dt>Name</dt>
              <dd>{order.customerName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{order.customerEmail}</dd>
            </div>
            <div>
              <dt>Order number</dt>
              <dd>{order.id}</dd>
            </div>
          </dl>
          <CancelOrder order={order} />
        </div>
        <Summary totals={order} />
      </div>
    </>
  );
}
