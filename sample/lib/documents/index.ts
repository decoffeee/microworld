/**
 * Frozen shared contract for the backend `documents` domain (18 endpoints,
 * backend v1.2.0) — the canonical file foundation for the whole system.
 * Imported by the /documents library, case attachments, and anywhere else a
 * file is stored or retrieved. See
 * `apps/mintflow/docs/api-contracts/documents.md` for the digest this traces to.
 *
 * The module is deliberately domain-neutral: it holds bytes and knows nothing
 * about what they mean. There is no generic attachment model — linkage lives on
 * the consumer's side (`work.WorkAttachment.document_id`,
 * `profiles.ProfilePhoto.document`), never here.
 *
 * Three facts every consumer has to know:
 *
 * - **A `201` does not mean downloadable.** Images release immediately;
 *   everything else is quarantined pending an asynchronous scan with no
 *   completion signal and no upper bound. Always branch on
 *   `fileAvailability()` from `./scan`, never on the upload succeeding.
 * - **Read access and download access are separate authorities.** A `403` on
 *   download after a successful metadata read is designed behaviour.
 * - **`confidential` and `restricted` documents are visible only to their
 *   owner and to superusers**, whatever permissions anyone else holds — so an
 *   empty list usually means the visibility filter, not an empty organization.
 */

export * from "./enums";
export * from "./types";
export * from "./queryKeys";
export * from "./errors";
export * from "./scan";
export * from "./api";
export * from "./upload";
export * from "./commands";
export * from "./mutations";
