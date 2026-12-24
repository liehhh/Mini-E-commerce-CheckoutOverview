import { MAX_QUANTITY, type Product } from '@mini-checkout/contracts';
import { useCart } from '../cart/cart-context.ts';
import button from '../components/button.module.css';
import { formatCents } from '../format.ts';
import styles from './ProductCard.module.css';

const LOW_STOCK = 5;

function describeStock(stock: number) {
  if (stock === 0) {
    return 'Sold out';
  }
  return stock <= LOW_STOCK ? `Only ${stock} left` : `${stock} in stock`;
}

export function ProductCard({ product }: { product: Product }) {
  const { items, setQuantity, announce } = useCart();
  const { id, name, description, imageUrl, priceCents, stock } = product;

  const inCart = items.find((item) => item.productId === id)?.quantity ?? 0;
  const isSoldOut = stock === 0;
  const isAtLimit = inCart >= Math.min(stock, MAX_QUANTITY);

  function handleAdd() {
    if (isAtLimit) {
      announce(`You already have all available ${name} in your cart.`);
      return;
    }
    setQuantity(id, inCart + 1);
    announce(`${name} added. ${inCart + 1} in your cart.`);
  }

  return (
    <li className={styles.card}>
      <img
        className={isSoldOut ? styles.soldOutImage : styles.image}
        src={imageUrl}
        alt=""
        width="400"
        height="400"
      />
      <div className={styles.details}>
        <div className={styles.heading}>
          <h2 className={styles.name}>{name}</h2>
          <p className={styles.price}>{formatCents(priceCents)}</p>
        </div>
        <p className={styles.description}>{description}</p>
        <p className={stock <= LOW_STOCK ? styles.lowStock : styles.stock}>
          {describeStock(stock)}
        </p>
        <div className={styles.actions}>
          {/* At the limit the button stays focusable, so keyboard users who
              just added the last unit do not lose their place. */}
          <button
            className={button.button}
            disabled={isSoldOut}
            aria-disabled={isAtLimit}
            aria-label={`${isSoldOut ? 'Sold out' : 'Add to cart'}: ${name}`}
            onClick={handleAdd}
          >
            {isSoldOut ? 'Sold out' : 'Add to cart'}
          </button>
          {inCart > 0 && (
            <p className={styles.inCart}>
              {inCart} in cart{isAtLimit && ' (maximum)'}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
