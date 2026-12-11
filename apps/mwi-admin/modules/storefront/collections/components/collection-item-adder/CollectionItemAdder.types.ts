export interface CollectionItemAdderProps {
  collectionId: string;
  /** Product ids already in the collection — hidden from the picker's hits. */
  excludeIds: string[];
  /** The collection holds its 200 — the picker gives way to a sentence. */
  full: boolean;
}
