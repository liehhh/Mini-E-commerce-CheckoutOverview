import type { Order } from '@mini-checkout/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { ApiError, cancelOrder } from '../api.ts';
import { useCart } from '../cart/cart-context.ts';
import button from '../components/button.module.css';
import page from '../components/page.module.css';
import styles from './CancelOrder.module.css';

function isAlreadyCancelled(error: Error | null) {
  return error instanceof ApiError && error.code === 'ORDER_ALREADY_CANCELLED';
}

export function CancelOrder({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const { announce } = useCart();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const cancel = useMutation({
    mutationFn: () => cancelOrder(order.id),
    // When offline, fail at once instead of waiting silently.
    networkMode: 'always',
    onSuccess: (cancelled) => {
      queryClient.setQueryData(['order', order.id], cancelled);
      announce('Your order is cancelled.');
    },
    // The order may be cancelled anyway: in another tab, or by this request when
    // only its answer was lost. Waiting here keeps the dialog open until we know.
    onError: () =>
      queryClient.invalidateQueries({ queryKey: ['order', order.id] }),
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ['products'],
        refetchType: 'all',
      });
      dialogRef.current?.close();
      // The cancel button may be gone, so keep keyboard users on the page.
      document.getElementById('content')?.focus();
    },
  });

  if (order.status === 'cancelled') {
    return (
      isAlreadyCancelled(cancel.error) && (
        <p className={page.notice} role="alert">
          This order was already cancelled, so nothing else changed.
        </p>
      )
    );
  }

  return (
    <>
      {cancel.isError && (
        <p className={page.notice} role="alert">
          We could not cancel your order. Please try again in a moment.
        </p>
      )}
      <button
        className={button.button}
        onClick={() => dialogRef.current?.showModal()}
      >
        Cancel order
      </button>
      {/* The browser traps focus, closes on Escape and returns focus. */}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="cancel-title"
        aria-describedby="cancel-text"
      >
        <h2 id="cancel-title">Cancel this order?</h2>
        <p id="cancel-text">You cannot undo this.</p>
        <div className={styles.actions}>
          <button
            className={button.button}
            onClick={() => dialogRef.current?.close()}
          >
            Keep order
          </button>
          <button
            className={button.primary}
            aria-disabled={cancel.isPending}
            onClick={() => {
              if (!cancel.isPending) {
                cancel.mutate();
              }
            }}
          >
            {cancel.isPending ? 'Cancelling…' : 'Yes, cancel order'}
          </button>
        </div>
      </dialog>
    </>
  );
}
