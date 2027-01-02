# 17 — Dealer Invite Campaign Portal

**Status:** v1. Decision `DEC-003`. Address: `https://dealers.onwaymarket.in`.

## 1. Goal

Invite used-car dealers to Sell-Ox and collect their catalogs. The marketing team works from one list: import a sheet,
call each dealer, record what happened, and keep what the dealer sends.

```
Import sheet -> New -> call -> Not connected / Called / Callback waiting -> In progress -> Deal done -> Live on Sell-Ox
                                                                         \-> Not interested / Wrong number
```

## 2. Statuses

The portal uses the existing `DealerLeadStage`, with four values added.

| Shown as | Value | Meaning |
|---|---|---|
| New | `DISCOVERED` | Nobody has called yet |
| Not connected | `NO_ANSWER` | Called, no answer |
| Called | `CONTACTED` | Spoke to the dealer |
| Callback waiting | `CALLBACK_WAITING` | A call back is due, with date and time |
| In progress | `IN_PROGRESS` | Discussing the deal |
| Deal done | `CONSENTED` | Dealer agreed to put the catalog on Sell-Ox |
| Live on Sell-Ox | `LIVE_SYNCING` | Catalog is published |
| Not interested | `REJECTED` | |
| Wrong number | `WRONG_NUMBER` | |

The catalog is tracked apart from the call: Not asked, Asked, Received. Adding a catalog file or link sets Received.

## 3. Importing a sheet

Excel (`.xlsx`, `.xls`), `.ods`, CSV, or cells pasted from Google Sheets. The browser reads the sheet and matches its
columns; the person can correct the match. The server checks every row and shows the result before anything is saved.

- Dealers are matched by main phone number. A dealer already in the list only gets blanks filled; nothing is overwritten.
  Other numbers are not used for matching, because branches share a head-office number.
- Without a phone number, name + district + place is used.
- `Not listed`, `NA` and `-` count as blank. Several numbers in one cell are split.
- The place filter uses the last part of the address that is not the district.
- Columns the portal does not know stay with the dealer as extra details.
- Undo removes the dealers that import added, except those somebody has already worked on.

## 4. Access

- `MODERATOR` and `ADMIN` accounts, and people on the dealer team (`dealer_team_members`), who sign in with an SMS code.
- An admin adds team members by phone number on the Team page. Team members get no moderation rights.
- Membership is checked on every request, so removing someone works at once.

## 5. Files

Uploads go straight to storage under `dealer-files/`, which is private. Each download needs a link that lives 5 minutes.
PDF, images, Excel, CSV, Word, text, ZIP and MP4, up to 50 MB. HTML and SVG are refused.

## 6. Code map

| Part | Path |
|---|---|
| Contract | `packages/contracts/src/dto/dealerCampaign.ts` |
| Tables | `packages/db/prisma/schema.prisma`, migration `20270102090000_dealer_campaign_portal` |
| API | `api/src/modules/dealers/`, routes under `/v1/admin/dealers` |
| Screens | `admin/src/app/dealers/`, shell in `admin/src/components/dealers/` |
| Address | `infra/vps/nginx-tls.conf`: only the portal's own paths are public, the admin console is not |

The older dealer page at `partners.onwaymarket.in` shares the same `dealer_leads` table. It knows only the first five
statuses, so it shows a dealer with one of the new ones incorrectly. Change statuses in this portal.

## 7. Later

1. Turn a received catalog into listings with the Listing Import Portal (`docs/16`).
2. An upload link the dealer can open without an account.
3. Callback reminders by notification.
