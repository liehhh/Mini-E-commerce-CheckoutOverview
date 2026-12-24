import type { ReactNode } from 'react';
import styles from './Message.module.css';

interface Props {
  title: string;
  text: string;
  // A link or button that helps the customer continue.
  action: ReactNode;
  role?: 'alert';
}

// Fills the page when there is nothing else to show.
export function Message({ title, text, action, role }: Props) {
  return (
    <div className={styles.message} role={role}>
      <h1>{title}</h1>
      <p>{text}</p>
      {action}
    </div>
  );
}
