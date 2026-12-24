import type { ReactNode } from 'react';
import styles from './Message.module.css';
import { PageHeading } from './PageHeading.tsx';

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
      <PageHeading>{title}</PageHeading>
      <p>{text}</p>
      {action}
    </div>
  );
}
