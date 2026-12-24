import { Link } from 'react-router';
import button from './components/button.module.css';
import { Message } from './components/Message.tsx';

export function NotFoundPage() {
  return (
    <>
      <title>Page not found | Stillroom</title>
      <Message
        title="Page not found"
        text="This address does not exist. It may have been moved or mistyped."
        action={
          <Link className={button.button} to="/">
            See all products
          </Link>
        }
      />
    </>
  );
}
