import { MAX_QUANTITY, type QuoteLine } from '@mini-checkout/contracts';
import { useRef } from 'react';
import button from '../components/button.module.css';
import { formatCents } from '../format.ts';
import { useCart } from './cart-context.ts';
import styles from './CartPage.module.css';

interface Props {
  line: QuoteLine;
  // The quantity in the cart now. The line can still hold the previous one.
  quantity: number;
}

export function CartLine({ line, quantity }: Props) {
  const { setQuantity, removeItems, announce } = useCart();
  const quantityRef = useRef<HTMLSelectElement>(null);
  const { productId, name, imageUrl, unitPriceCents, stock } = line;

  const isShort = quantity > stock;
  const limit = Math.min(stock, MAX_QUANTITY);
  const choices = Array.from({ length: limit }, (_, index) => index + 1);
  const quantityId = `quantity-${productId}`;
  const problemId = `problem-${productId}`;

  function changeQuantity(newQuantity: number) {
    setQuantity(productId, newQuantity);
    announce(`${name} quantity is now ${newQuantity}.`);
  }

  function handleReduce() {
    changeQuantity(stock);
    // This button disappears, so move focus to the closest control.
    quantityRef.current?.focus();
  }

  function handleRemove() {
    removeItems([productId]);
    announce(`${name} removed from your cart.`);
    document.getElementById('content')?.focus();
  }

  return (
    <li className={styles.line}>
      <img src={imageUrl} alt="" width="400" height="400" />
      <div>
        <h2 className={styles.name}>{name}</h2>
        <p className={styles.unitPrice}>{formatCents(unitPriceCents)} each</p>
      </div>
      <p className={`${styles.lineTotal} ${styles.amount}`}>
        <span className="visually-hidden">Line total: </span>
        {formatCents(line.lineTotalCents)}
      </p>
      {isShort && (
        <div className={styles.problem} id={problemId}>
          {stock === 0 ? (
            <p>This is now sold out. Please remove it from your cart.</p>
          ) : (
            <>
              <p>
                Only {stock} left, but you have {quantity} in your cart.
              </p>
              <button className={button.button} onClick={handleReduce}>
                Reduce to {stock}
              </button>
            </>
          )}
        </div>
      )}
      <div className={styles.controls}>
        <label htmlFor={quantityId}>
          Quantity<span className="visually-hidden"> of {name}</span>
        </label>
        <select
          ref={quantityRef}
          id={quantityId}
          value={quantity}
          disabled={stock === 0}
          aria-describedby={isShort ? problemId : undefined}
          onChange={(event) => changeQuantity(Number(event.target.value))}
        >
          {choices.map((choice) => (
            <option key={choice}>{choice}</option>
          ))}
          {isShort && <option disabled>{quantity}</option>}
        </select>
        <button className={styles.remove} onClick={handleRemove}>
          Remove<span className="visually-hidden"> {name}</span>
        </button>
      </div>
    </li>
  );
}
