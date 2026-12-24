const SHIPPING_CENTS = 500;
const FREE_SHIPPING_FROM_CENTS = 5000;

export function calculateLineTotal(unitPriceCents: number, quantity: number) {
  return unitPriceCents * quantity;
}

export function calculateTotals(lineTotalsCents: number[]) {
  const subtotalCents = lineTotalsCents.reduce((sum, line) => sum + line, 0);
  const isFreeShipping =
    lineTotalsCents.length === 0 || subtotalCents >= FREE_SHIPPING_FROM_CENTS;
  const shippingCents = isFreeShipping ? 0 : SHIPPING_CENTS;

  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}
