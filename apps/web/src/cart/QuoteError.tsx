import button from '../components/button.module.css';
import { Message } from '../components/Message.tsx';

export function QuoteError({ onRetry }: { onRetry: () => void }) {
  return (
    <Message
      role="alert"
      title="We could not load your cart"
      text="Your products are saved, but we cannot get current prices. Please try again in a moment."
      action={
        <button className={button.button} onClick={onRetry}>
          Try again
        </button>
      }
    />
  );
}
