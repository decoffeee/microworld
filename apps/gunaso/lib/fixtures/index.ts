/**
 * The shared fixture seed.
 *
 * **Only a module's `.fixtures.ts` may import from here.** A component, a hook,
 * or an `.api.ts` reaching into this directory is the seam leaking, and it is
 * what makes "swap the body and delete the fixtures" stop being true.
 *
 * Delete this whole directory when the backend is wired.
 */
export {
  findSeedComplaint,
  findSeedComplaintByPublicId,
  PUBLIC_ID_ALPHABET,
  SEED_ACTOR,
  SEED_BODIES,
  SEED_CATEGORIES,
  SEED_COMPLAINTS,
  SEED_DISTRICTS,
  SEED_FEATURED_COMPLAINT_ID,
  SEED_PEOPLE,
  SEED_PROVINCES,
  SEED_SERVICE_TYPES,
  SEED_SUBCATEGORIES,
  seedPersonName,
} from "./seed";

export type {
  SeedComplaint,
  SeedComplaintStatus,
  SeedDate,
  SeedGovernmentBody,
  SeedIdentityMode,
  SeedPerson,
  SeedSourceChannel,
  SeedVocabularyEntry,
} from "./seed.types";
