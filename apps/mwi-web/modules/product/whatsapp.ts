import type { PropProductData } from "./types";

/**
 * Builds the wa.me deep link behind "Place Order".
 *
 * The message is pre-filled so the customer only has to hit send: the product
 * code identifies what they want and the offer code (when the product carries
 * one) tells sales which promotion to honour.
 *
 * `whatsappNumber` is digits only, country code included (`useWhatsAppNumber`).
 */
export function buildWhatsAppOrderUrl(
  product: PropProductData,
  whatsappNumber: string,
): string {
  const lines = [
    `Hi, I'd like to place an order.`,
    ``,
    `Product: ${product.shortName}`,
    `Product Code: ${product.productCode}`,
  ];

  if (product.offerCode) {
    lines.push(`Offer Code: ${product.offerCode}`);
  }

  if (product.price) {
    lines.push(`Price: ${product.currency} ${product.price}`);
  }

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}
