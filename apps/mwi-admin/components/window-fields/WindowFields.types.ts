export interface WindowFieldsProps {
  /** Form field holding the start as a Nepal wall time string, or `null`. */
  fromName?: string;
  /** Form field holding the end as a Nepal wall time string, or `null`. */
  untilName?: string;
  /** Both ends optional (collections, hero) or both required (campaigns). */
  required?: boolean;
  fromLabel?: string;
  untilLabel?: string;
  /** One sentence under the pair. */
  description?: string;
  disabled?: boolean;
}
