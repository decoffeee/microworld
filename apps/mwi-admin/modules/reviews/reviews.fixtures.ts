import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import { isReviewStatus, REVIEWS_ERROR } from "./reviews.constants";
import type {
  ModerateReviewInput,
  ReviewModeration,
  ReviewStatus,
} from "./reviews.types";

/**
 * The stand-in for `customers`'s two review endpoints.
 *
 * Same posture as `catalogue/stock/stock.fixtures.ts`: it enforces the rules
 * the real API enforces — a validated `?status=`, and "must be `pending` to
 * be moderated" — so every branch the screen handles is reachable under
 * fixtures rather than first met at the Phase 10 cutover.
 *
 * ## The seed exists to stress the excerpt, not just the tones
 *
 * One row (`R_LONGWINDED`) carries a body several times the length of the
 * others — the review body is user-submitted text of unbounded length, and
 * `reviewExcerpt` plus the column's own `truncate` have to survive it, not
 * just a seed written to be convenient. One row (`R_EDITED`) is `pending`
 * with `is_edited: true`, the case `is_edited` earns its column for — a
 * second look, not a first opinion.
 *
 * State is module-scoped and in memory: it resets on reload, which is what
 * a fixture server should do.
 */

const R_ZENBOOK = "r0000001-0000-4000-8000-000000000001";
const R_IPHONE = "r0000001-0000-4000-8000-000000000002";
const R_EDITED = "r0000001-0000-4000-8000-000000000004";
const R_LONGWINDED = "r0000001-0000-4000-8000-000000000005";
const R_MONITOR_PUB = "r0000001-0000-4000-8000-000000000006";
const R_CHARGER_PUB = "r0000001-0000-4000-8000-000000000007";
const R_HEADSET_PUB = "r0000001-0000-4000-8000-000000000008";
const R_MOUSE_REJ = "r0000001-0000-4000-8000-000000000009";
const R_KEYBOARD_REJ = "r0000001-0000-4000-8000-000000000010";

const reviews: ReviewModeration[] = [
  // ─── Waiting — oldest first is the read order the screen renders in ───────
  {
    id: R_ZENBOOK,
    customer_email: "sabina.k@example.com",
    customer_name: "Sabina Karki",
    product: "p0000001-0000-4000-8000-000000000001",
    product_name: "Asus Zenbook 14 OLED",
    rating: 4,
    title: "Great screen, average battery",
    body: "The OLED panel is genuinely gorgeous for the price and colours pop in a way I did not expect at this range. Battery life is the one letdown — I get maybe five hours with normal browsing and a couple of video calls, well short of what was advertised. Still happy with the purchase overall.",
    status: "pending",
    is_edited: false,
    moderation_note: "",
    created_at: "2026-08-20T04:10:00Z",
  },
  {
    id: R_IPHONE,
    customer_email: "rohan.thapa@example.com",
    customer_name: "Rohan Thapa",
    product: "p0000001-0000-4000-8000-000000000002",
    product_name: "Apple iPhone 15",
    rating: 5,
    title: "Worth every rupee",
    body: "Camera is a huge step up from my old phone and the battery easily gets me through a full day of heavy use. Delivery was fast too.",
    status: "pending",
    is_edited: false,
    moderation_note: "",
    created_at: "2026-08-22T09:45:00Z",
  },
  {
    id: R_EDITED,
    customer_email: "nisha.gurung@example.com",
    customer_name: "Nisha Gurung",
    product: "p0000001-0000-4000-8000-000000000003",
    product_name: "Samsung Galaxy Watch 6",
    rating: 2,
    title: "Strap broke within a week — updated",
    body: "The original strap snapped after five days of normal wear. I edited this after the shop replaced it under warranty without any fuss, so raising it from one star to two — still would have liked a sturdier strap in the box to begin with.",
    status: "pending",
    // Re-entered the queue after the customer changed it — `is_edited` is
    // the whole reason this column exists.
    is_edited: true,
    moderation_note: "",
    created_at: "2026-08-25T12:00:00Z",
  },
  {
    id: R_LONGWINDED,
    customer_email: "prakash.rai@example.com",
    customer_name: "Prakash Rai",
    product: "p0000001-0000-4000-8000-000000000004",
    product_name: "LG UltraGear 27GP850",
    rating: 3,
    title: "A genuinely mixed bag, and I want to explain every part of why",
    body: "I have been using this monitor for close to a month now and I keep going back and forth on how I actually feel about it, so bear with me while I try to lay out the whole picture rather than just a star rating that cannot carry any of this nuance. The panel itself is excellent for the price — colours are vivid without looking oversaturated, and the 165Hz refresh rate is a genuine upgrade over the 60Hz panel I was using before, especially for fast-paced games where I used to get noticeable smearing. HDR looks decent in supported titles, though it is nowhere near as punchy as a proper local-dimming panel, which I did not expect at this price point anyway so that is not really a complaint. Where things fall apart a little is the stand: it wobbles more than I would like when I bump the desk, and the height adjustment has a noticeably gritty feel compared to my previous monitor, like there is not quite enough lubrication in the mechanism. I also had to fiddle with the OSD menu for a good ten minutes before I found the setting to disable the power LED, which is far brighter than it has any right to be in a dark room. None of these are dealbreakers on their own, but stacked together they took what would have been an easy five-star review down a couple of notches. If you mainly care about the panel and refresh rate you will likely be very happy; if build quality of the stand matters a lot to you, temper your expectations a little.",
    status: "pending",
    is_edited: false,
    moderation_note: "",
    created_at: "2026-08-27T15:30:00Z",
  },

  // ─── Published — read-only history; no verdict action renders here ────────
  {
    id: R_MONITOR_PUB,
    customer_email: "anita.shrestha@example.com",
    customer_name: "Anita Shrestha",
    product: "p0000001-0000-4000-8000-000000000004",
    product_name: "LG UltraGear 27GP850",
    rating: 5,
    title: "Perfect for both work and gaming",
    body: "Sharp text for spreadsheets during the day, smooth for games in the evening. No complaints.",
    status: "published",
    is_edited: false,
    moderation_note: "",
    created_at: "2026-07-10T06:00:00Z",
  },
  {
    id: R_CHARGER_PUB,
    customer_email: "bikash.lama@example.com",
    customer_name: "Bikash Lama",
    product: "p0000001-0000-4000-8000-000000000006",
    product_name: "Anker 65W GaN Charger",
    rating: 4,
    title: "Small and does the job",
    body: "Charges my laptop and phone from one brick. A little warm under sustained load but nothing worrying.",
    status: "published",
    is_edited: false,
    // Approval notes are stored but surface nowhere (`customers` §9) — this
    // row proves the fixture models that rather than leaving it blank by
    // omission.
    moderation_note: "Clean review, approved without changes.",
    created_at: "2026-07-15T11:20:00Z",
  },
  {
    id: R_HEADSET_PUB,
    customer_email: "sujata.oli@example.com",
    customer_name: "Sujata Oli",
    product: "p0000001-0000-4000-8000-000000000005",
    product_name: "Logitech G Pro X Headset",
    rating: 5,
    title: "Comfortable for long sessions",
    body: "Wore these for a full day at a LAN event without any ear fatigue. Mic quality is clear on calls too.",
    status: "published",
    is_edited: false,
    moderation_note: "",
    created_at: "2026-07-18T08:00:00Z",
  },

  // ─── Rejected — read-only history; the slot stays occupied until edited ───
  {
    id: R_MOUSE_REJ,
    customer_email: "deepak.basnet@example.com",
    customer_name: "Deepak Basnet",
    product: "p0000001-0000-4000-8000-000000000002",
    product_name: "Apple iPhone 15",
    rating: 1,
    title: "Wrong product review",
    body: "This review was actually about a mouse I bought elsewhere, not this phone — posted to the wrong listing by mistake.",
    status: "rejected",
    is_edited: false,
    moderation_note:
      "Not about this product — asked the customer to repost against the right listing.",
    created_at: "2026-07-05T10:15:00Z",
  },
  {
    id: R_KEYBOARD_REJ,
    customer_email: "manisha.adhikari@example.com",
    customer_name: "Manisha Adhikari",
    product: "p0000001-0000-4000-8000-000000000001",
    product_name: "Asus Zenbook 14 OLED",
    rating: 1,
    title: "!!!!!!!!!",
    body: "Contains a phone number and a request to contact the reviewer directly for a 'better deal' outside the shop.",
    status: "rejected",
    is_edited: false,
    moderation_note:
      "Contact-info solicitation — against the review guidelines.",
    created_at: "2026-07-08T13:40:00Z",
  },
];

function requireReview(id: string): ReviewModeration {
  const review = reviews.find((row) => row.id === id);
  if (!review) throw REVIEWS_ERROR("NOT_FOUND");
  return review;
}

/**
 * DRF's own behaviour, reproduced: an out-of-range page is a plain 404 with
 * no body, so nothing here can report a total for it. `reviews.api.ts` is
 * the one place that decides what an out-of-range page *means* to the
 * screen.
 */
function paginate<T>(
  rows: T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (page > totalPages) {
    throw REVIEWS_ERROR("NOT_FOUND");
  }
  const start = (page - 1) * pageSize;
  return { rows: rows.slice(start, start + pageSize), total };
}

/**
 * `GET /customers/admin/reviews/?status=` — the moderation queue, oldest
 * first within the requested status. An omitted `status` gets the
 * endpoint's own default, `pending`.
 */
export function listReviews(input: {
  page?: number;
  pageSize?: number;
  status?: ReviewStatus;
}): { rows: ReviewModeration[]; total: number } {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  const status = input.status ?? "pending";

  // Defensive only — every tab in this module sends one of the three valid
  // values or nothing at all; nothing in the UI can construct a free-text
  // one. Modelled anyway because `customers` "The two `?status=` filters
  // behave differently" documents it as this endpoint's one behaviour that
  // is *not* shared with the customer list, which fails open instead.
  if (!isReviewStatus(status)) {
    throw REVIEWS_ERROR("VALIDATION_ERROR", {
      status: ["Must be one of pending, published, rejected."],
    });
  }

  const filtered = reviews
    .filter((review) => review.status === status)
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

  return paginate(filtered, page, pageSize);
}

/**
 * `POST /customers/admin/reviews/<id>/moderate/` — `customers`
 * "Review moderation": *"a review must be `pending` to be moderated"* —
 * reproduced here as a synchronous check, since a fixture has no concurrent
 * requests to race against. The one real way to hit
 * `CUSTOMERS_REVIEW_STATUS_INVALID` from this screen is exactly what it
 * models: two operators (or two tabs) moderating the same row.
 */
export function moderateReview(
  reviewId: string,
  input: ModerateReviewInput,
): ReviewModeration {
  const review = requireReview(reviewId);
  if (review.status !== "pending") {
    throw REVIEWS_ERROR("CUSTOMERS_REVIEW_STATUS_INVALID");
  }

  review.status = input.approve ? "published" : "rejected";
  review.moderation_note = input.note;
  return { ...review };
}
