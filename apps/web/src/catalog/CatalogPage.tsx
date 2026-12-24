import { useQuery } from '@tanstack/react-query';
import { fetchProducts } from '../api.ts';
import button from '../components/button.module.css';
import { Message } from '../components/Message.tsx';
import { PageHeading } from '../components/PageHeading.tsx';
import styles from './CatalogPage.module.css';
import { ProductCard } from './ProductCard.tsx';

export function CatalogPage() {
  const products = useQuery({
    queryKey: ['products'],
    queryFn: ({ signal }) => fetchProducts(signal),
  });

  return (
    <>
      <title>All products | Stillroom</title>
      {products.data ? (
        <>
          <PageHeading>All products</PageHeading>
          {products.data.length === 0 ? (
            <p className={styles.note}>There is nothing for sale right now.</p>
          ) : (
            <ul className={styles.grid}>
              {products.data.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </ul>
          )}
        </>
      ) : products.isError ? (
        <Message
          role="alert"
          title="We could not load the products"
          text="The shop is not responding. Please try again in a moment."
          action={
            <button
              className={button.button}
              onClick={() => void products.refetch()}
            >
              Try again
            </button>
          }
        />
      ) : (
        <p className={styles.note} role="status">
          Loading products…
        </p>
      )}
    </>
  );
}
