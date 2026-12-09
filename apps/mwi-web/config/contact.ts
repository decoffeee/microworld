/**
 * Contact channels for the storefront.
 *
 * The WhatsApp number is where orders are funnelled — the "Place Order" button
 * on a product page opens a chat with it, pre-filled with the product code and
 * the offer code. The store profile's `whatsapp_number` is the source
 * (`useWhatsAppNumber` in `modules/company`); this env-configured number is the
 * fallback while the profile loads or when staff have not set one.
 */

/** Digits only, including country code — wa.me rejects "+", spaces and dashes. */
export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "9779812341234";
