# 16 — Listing Import Portal

**Status:** v1 built · **Date:** 2027-01-01 · **Decision:** `DEC-002` · **UI:** admin console `/imports` · **API:** `/v1/admin/imports*`

## 1. Goal

Fill Sell-Ox with real, complete, reachable ads, using a web portal where staff can bring listings in, check them,
write them to the database in batches, and undo any batch.

An imported ad is only useful if three things are true:

| Requirement | Why Sell-Ox needs it |
|---|---|
| The seller has a Sell-Ox account with a verified phone | Chat, offers, visits, masked calls and reviews all need a seller who can answer |
| The fields match the category schema | Filters, map pins, compare and fair-price all read these fields |
| The photos are the seller's originals | Moderation already treats copied photos as `SCAM_STOLEN_PHOTO`; `pHash` checks flag them |

## 2. Facebook Marketplace: what we do and do not do

**The portal does not crawl Facebook, OLX or similar sites.**

1. **Meta forbids it.** Its terms bar automated collection without prior permission, and its developer documentation says
   even unsuccessful attempts count. Meta has sued companies over this. The account, app and domain at risk would be ours.
   Source: <https://developers.facebook.com/docs/development/terms-and-policies/automated-data-collection/>
2. **The ads would not work.** A copied ad has no seller behind it on Sell-Ox. Buyers would message nobody, and sold items
   would stay live. For a new marketplace that is worse than having fewer ads.
3. **The photos and details belong to other people.** Removing another site's watermark does not change who owns the photo.
   Names and phone numbers are personal data; the consent duties in India's DPDP Rules are due to apply from about May 2027.
4. **Our own code already bans it.** `DISALLOWED_THIRD_PARTY_DOMAINS` in `api/src/modules/partners/catalogIngestion.ts`
   blocks `facebook.com`, `olx.in` and others. That list stays as it is.

**How Facebook sellers get onto Sell-Ox instead:**

```
Staff find an ad on Marketplace (by hand)
  -> message the seller: "List it free on Sell-Ox too? We will set it up for you."
  -> seller says yes, signs up by phone OTP, sends the ad text and original photos
  -> staff paste the text into the portal, fix what the checks flag, attach photos
  -> publish; the ad belongs to the seller, who gets the chats and offers
```

Original photos have no watermark, so that requirement is met without editing anyone's image.

Dealers give the most ads per conversation: one agreement with a used-car or property dealer can bring a whole stock list.
Dealer discovery and consented catalog sync already exist at `/partners`.

### Sources

| Source | Input | Version |
|---|---|---|
| Seller's own ad text (Facebook, OLX, WhatsApp) | Paste | v1 |
| Dealer or shop stock list | CSV | v1 |
| Partner or licensed feed | JSON | v1 |
| Car dealer sheet or website, scheduled sync | Existing `/partners` sync | exists |
| Seller's own Facebook data export | Upload | later; file format must be checked first |
| Meta-approved API access | API | only if Meta grants it |

## 3. Workflow

```
 1 Intake      paste / CSV / JSON + how the seller agreed
 2 Validate    automatic checks      -> NEEDS_FIX or READY
 3 Review      staff edit, approve or reject      -> APPROVED / REJECTED
 4 Apply       write to the database -> APPLIED   (new ad = private DRAFT; existing ad = updated)
 5 Photos      upload originals      -> existing media pipeline strips EXIF, resizes, computes pHash
 6 Publish     normal publish rules  -> PUBLISHED (or PENDING_REVIEW if moderation asks)
 7 Undo        whole batch or chosen rows -> UNDONE; can be reopened and applied again
```

Nothing is public before step 6.

### Checks

Errors block approval. Warnings are shown to the reviewer.

| Check | Level |
|---|---|
| Seller phone matches an active Sell-Ox account with a verified phone | Error |
| Category exists and is enabled; attributes pass its schema | Error |
| Sale/rent type, price and condition follow the category's rules | Error |
| Title 8 to 120 and description 20 to 4,000 characters, in English (the same rule as the normal sell form) | Error |
| Location is a known locality, or coordinates inside India | Error |
| Phone number, email or link inside the title or description | Error |
| Prohibited items; pet and wildlife rules | Error |
| Same reference twice in one batch. Give every dealer row its own `ref` or SKU; without one, two rows with the same title and category clash | Error |
| Same seller already has an ad with the same title and category | Warning |
| Sale price far from the local median for the category (below 40% or above 250%) | Warning |

People, not code, confirm two things: the seller agreed (at intake), and the photos are originals without another site's
watermark (at publish). Both confirmations are recorded with the staff member's ID.

### Update

A row updates an existing ad instead of creating one when the same seller and reference were imported before and that ad
is still a draft, live or paused. The values before and after are stored on the row, which is what makes undo possible.
An update does not move the ad's map pin.

### Undo

| Row was | Undo does | Skipped and reported when |
|---|---|---|
| New ad | Removes the ad through the normal listing rules | `SOLD`; `RESERVED`; buyers have started chats (staff can choose to include these) |
| Update | Restores the earlier values | The seller has changed those values since; the ad is `SOLD` or `RESERVED`; a later import changed the same ad |

Undo never hard-deletes, and never overwrites a seller's later edit. One failed row does not stop the others.
Every action can be retried safely: a row that is already done is not done twice.

## 4. Data model

`listing_import_batches` — name, origin, permission basis and note, who confirmed it, whether staff may publish, status.
`listing_import_items` — row data, checks, status, operation, seller, linked listing, before/after values.
`listing_import_events` — append-only log of who did what.

Personal data is kept small: the raw file is not stored, the seller's phone is cleared from the row as soon as it is
matched to an account, and API responses show it masked.

## 5. API (staff only)

| Route | Role |
|---|---|
| `POST /v1/admin/imports` · `GET /v1/admin/imports` · `GET /v1/admin/imports/:id` | `MODERATOR`, `ADMIN` |
| `PATCH /v1/admin/imports/:id/items/:itemId` | `MODERATOR`, `ADMIN` |
| `POST /v1/admin/imports/:id/{revalidate,decide,reopen}` | `MODERATOR`, `ADMIN` |
| `POST /v1/admin/imports/:id/items/:itemId/photos` · `…/photos/:mediaId/complete` | `MODERATOR`, `ADMIN` |
| `POST /v1/admin/imports/:id/{apply,publish,undo}` | `ADMIN` |

Limits: 200 rows and 1,000,000 characters per batch. Normal seller limits still apply: at most 100 drafts at a time and,
by default, 20 published ads a month. A large dealer batch will stop at those limits, with the reason shown on each row.

## 6. Code map

| Part | Path |
|---|---|
| Contract | `packages/contracts/src/dto/listingImport.ts` |
| Tables | `packages/db/prisma/schema.prisma`, migration `20270101090000_listing_import_portal` |
| Parsing and checks (no I/O) | `api/src/modules/imports/{parse,validate}.ts` |
| Service and routes | `api/src/modules/imports/{service,routes}.ts` |
| Portal page | `admin/src/app/imports/` |

## 7. Known gaps in the existing API

These were there before the portal and affect every listing, not only imported ones:

- Removing an ad does not close its open offers or visits, or end its boost. Undo behaves the same way, so use
  "include ads with chats" with care.
- The limit of 3 ads in a new account's first 24 hours is not enforced when publishing.

## 8. After v1

1. Message template and tracker for asking Marketplace sellers (who was asked, who agreed).
2. Claim link, so a seller can approve the draft and add photos from their own phone.
3. AI field extraction for messy pasted text, still reviewed by staff.
4. Automatic watermark detection as a warning at the photo step.
5. Background jobs for batches over 200 rows.
