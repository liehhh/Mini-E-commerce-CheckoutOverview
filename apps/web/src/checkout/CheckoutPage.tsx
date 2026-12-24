import {
  createOrderRequestSchema,
  type Order,
  type Quote,
} from '@mini-checkout/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError, createOrder } from '../api.ts';
import { useCart } from '../cart/cart-context.ts';
import { QuoteError } from '../cart/QuoteError.tsx';
import { useQuote } from '../cart/use-quote.ts';
import button from '../components/button.module.css';
import { ItemList } from '../components/ItemList.tsx';
import { Message } from '../components/Message.tsx';
import page from '../components/page.module.css';
import { PageHeading } from '../components/PageHeading.tsx';
import { Summary } from '../components/Summary.tsx';
import {
  useCheckout,
  type Attempt,
  type Customer,
} from './checkout-context.ts';
import styles from './CheckoutPage.module.css';
import { Field } from './Field.tsx';
import { describeRejection, type Rejection } from './rejection.ts';

// The shared schema decides what is valid. These explain it in plain words.
const FIELD_ERRORS: Customer = {
  customerName: 'Enter your name, using up to 100 characters.',
  customerEmail: 'Enter a valid email address, such as name@example.com.',
};

export function CheckoutPage() {
  const { items, notice, removeItems } = useCart();
  const { customer, setCustomer, attempt, setAttempt } = useCheckout();
  const quote = useQuote();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Partial<Customer>>({});
  const [rejection, setRejection] = useState<Rejection | null>(null);

  // An attempt keeps showing what was sent, even if the cart has changed since.
  const shownQuote = attempt?.quote ?? quote.data;
  const isSending = attempt?.status === 'sending';
  const canSubmit = attempt
    ? !isSending
    : !quote.isFetching && quote.data?.canCheckout === true;

  function changeField(field: keyof Customer, value: string) {
    setCustomer({ ...customer, [field]: value });
    setErrors({ ...errors, [field]: undefined });
  }

  async function finish(order: Order) {
    queryClient.setQueryData(['order', order.id], order);
    void queryClient.invalidateQueries({
      queryKey: ['products'],
      refetchType: 'all',
    });
    // Show the order before emptying the cart. Otherwise this page would appear
    // empty for a moment.
    await navigate(`/orders/${order.id}`, { replace: true, flushSync: true });
    removeItems(order.items.map((item) => item.productId));
    setCustomer({ customerName: '', customerEmail: '' });
    setAttempt(null);
  }

  async function send(newAttempt: Attempt) {
    setRejection(null);
    setAttempt({ ...newAttempt, status: 'sending' });

    let order: Order;
    try {
      order = await createOrder(newAttempt.key, newAttempt.request);
    } catch (error) {
      if (error instanceof ApiError) {
        // Nothing was saved, so unlock the form. The next click gets a new key.
        setAttempt(null);
        setRejection(describeRejection(error, newAttempt.quote));
        void quote.refetch();
      } else {
        setAttempt({ ...newAttempt, status: 'unknown' });
      }
      return;
    }
    await finish(order);
  }

  function startAttempt(currentQuote: Quote) {
    const result = createOrderRequestSchema.safeParse({
      ...customer,
      items,
      expectedTotalCents: currentQuote.totalCents,
    });
    if (result.success) {
      void send({
        key: crypto.randomUUID(),
        request: result.data,
        quote: currentQuote,
        status: 'sending',
      });
      return;
    }

    const invalid = result.error.issues.map((issue) => issue.path[0]);
    const fields = (['customerName', 'customerEmail'] as const).filter(
      (field) => invalid.includes(field),
    );
    setErrors(
      Object.fromEntries(fields.map((field) => [field, FIELD_ERRORS[field]])),
    );
    // Each input's ID is its field name.
    document.getElementById(fields[0] ?? '')?.focus();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    // Pressing Enter in a field submits even when the button is blocked.
    if (!canSubmit) {
      return;
    }
    if (attempt) {
      void send(attempt);
    } else if (quote.data) {
      startAttempt(quote.data);
    }
  }

  return (
    <>
      <title>Checkout | Stillroom</title>
      {notice && <p className={page.notice}>{notice}</p>}
      {!attempt && items.length === 0 ? (
        <Message
          title="Your cart is empty"
          text="Add a product before checking out."
          action={
            <Link className={button.button} to="/">
              See all products
            </Link>
          }
        />
      ) : !attempt && quote.isError ? (
        <QuoteError onRetry={() => void quote.refetch()} />
      ) : shownQuote ? (
        <>
          <PageHeading>Checkout</PageHeading>
          <div className={page.columns}>
            {/* First, so customers on phones see the total before the button. */}
            <Summary
              totals={shownQuote}
              isUpdating={!attempt && quote.isFetching}
              items={<ItemList items={shownQuote.lines} />}
            />
            <form className={styles.form} noValidate onSubmit={handleSubmit}>
              <Field
                id="customerName"
                label="Name"
                type="text"
                autoComplete="name"
                value={customer.customerName}
                error={errors.customerName}
                readOnly={attempt !== null}
                onChange={(value) => changeField('customerName', value)}
              />
              <Field
                id="customerEmail"
                label="Email"
                type="email"
                autoComplete="email"
                value={customer.customerEmail}
                error={errors.customerEmail}
                readOnly={attempt !== null}
                onChange={(value) => changeField('customerEmail', value)}
              />
              <p className={styles.demo}>
                This is a demo shop. No payment is taken and nothing is shipped.
              </p>
              {attempt?.status === 'unknown' && (
                <div className={styles.problem} role="alert">
                  <p>
                    <strong>We could not confirm your order.</strong> It may
                    already be placed, so your details are locked for now. Try
                    again to find out. This will not create a second order.
                  </p>
                </div>
              )}
              {rejection && (
                <div className={styles.problem} role="alert">
                  <p>{rejection.text}</p>
                  {rejection.isCartProblem && (
                    <Link to="/cart">Change your cart</Link>
                  )}
                </div>
              )}
              {!attempt &&
                !rejection &&
                !quote.isFetching &&
                !shownQuote.canCheckout && (
                  <div id="checkout-problem" className={styles.problem}>
                    <p>Some products do not have enough stock.</p>
                    <Link to="/cart">Change your cart</Link>
                  </div>
                )}
              <button
                className={button.primary}
                aria-disabled={!canSubmit}
                aria-describedby="summary-updating checkout-problem"
              >
                {isSending
                  ? 'Placing order…'
                  : attempt
                    ? 'Try again'
                    : 'Place order'}
              </button>
            </form>
          </div>
        </>
      ) : (
        <p role="status">Loading your checkout…</p>
      )}
    </>
  );
}
