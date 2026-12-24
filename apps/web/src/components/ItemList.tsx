import { formatCents } from '../format.ts';
import styles from './ItemList.module.css';

interface Item {
  productId: number;
  name: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export function ItemList({ items }: { items: Item[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.productId} className={styles.item}>
          <div>
            <p className={styles.name}>{item.name}</p>
            <p className={styles.quantity}>
              {item.quantity} × {formatCents(item.unitPriceCents)}
            </p>
          </div>
          <p className={styles.lineTotal}>{formatCents(item.lineTotalCents)}</p>
        </li>
      ))}
    </ul>
  );
}
