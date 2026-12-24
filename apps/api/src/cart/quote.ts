import type {
  CartItem,
  Product,
  Quote,
  QuoteLine,
} from '@mini-checkout/contracts';
import { calculateLineTotal, calculateTotals } from '../pricing.ts';
import { findProductsByIds } from '../products/repository.ts';

function findIssue(stock: number, quantity: number): QuoteLine['issue'] {
  if (stock === 0) {
    return 'OUT_OF_STOCK';
  }
  return stock < quantity ? 'INSUFFICIENT_STOCK' : null;
}

function toQuoteLine(product: Product, quantity: number): QuoteLine {
  return {
    productId: product.id,
    name: product.name,
    imageUrl: product.imageUrl,
    unitPriceCents: product.priceCents,
    quantity,
    lineTotalCents: calculateLineTotal(product.priceCents, quantity),
    stock: product.stock,
    issue: findIssue(product.stock, quantity),
  };
}

// Prices a cart from current product data. It never changes or reserves stock.
export async function quoteCart(items: CartItem[]): Promise<Quote> {
  const products = await findProductsByIds(items.map((item) => item.productId));
  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );

  const lines: QuoteLine[] = [];
  const unavailableProductIds: number[] = [];

  for (const { productId, quantity } of items) {
    const product = productsById.get(productId);
    if (product) {
      lines.push(toQuoteLine(product, quantity));
    } else {
      unavailableProductIds.push(productId);
    }
  }

  return {
    lines,
    unavailableProductIds,
    ...calculateTotals(lines.map((line) => line.lineTotalCents)),
    canCheckout:
      unavailableProductIds.length === 0 &&
      lines.every((line) => line.issue === null),
  };
}
