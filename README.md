# SphirWeb

Vue 3 frontend for the Sphir local API.

## Requirements

- Node 18+
- Sphir API running at `http://localhost:3000`

## Setup

```bash
npm install && npm run dev
```

App runs at **http://localhost:5173**

> If `npm` isn't found, add Node to your PATH first:
> ```bash
> export PATH="/opt/homebrew/opt/node@26/bin:$PATH"
> ```

All `/api` requests are proxied to `http://localhost:3000` by Vite, so no CORS issues.

## Pages

| Route | Page |
|-------|------|
| `/login` | Sign in (email + password); `?mode=signup` opens Sign Up |
| `/` | Dashboard — collection grid |
| `/c/:id` | Collection detail — cards list |
| `/clips` | My clips — temporary clips (shared in from the iOS app); save to collection(s), or delete |
| `/s/:token` | Public share page — read-only card or collection, no login |

### My clips

Clips are cards shared into Sphir (iOS share extension) that live outside every collection
(`GET /api/v1/clips`). The server deletes a clip 30 days after it is created unless it is saved to a
collection. The page shows each clip's sunset ("Deletes in N days" and the date), a warning style
once 80% of the lifetime has passed (6 days left) and a stronger one at 95% (1.5 days left).
Opening a clip offers "Save to collection(s)" (Unfiled Cards counts; the clip becomes a regular
card and leaves the list), "Back", and "Delete clip" (deletes at once). "+ Card" still creates
regular cards.

### Share link

Share (dashboard collections, the collection header, the card detail) copies `<origin>/s/<token>`.
A private item first opens a dialog with "Make public and copy link": a collection becomes public; a
card is unlocked, and when none of its collections is public its primary collection becomes public
too (the dialog names it). The public page shows only what others may see (unlocked cards in public
collections), the owner as "Shared by Saul D.", and "Join Sphir". Making the item private again breaks
the link.

## API endpoints used

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/v1/auth/sign_in` | Authenticate |
| `GET` | `/api/v1/folders` | List collections |
| `GET` | `/api/v1/users/get_businesses` | List all cards |
| `GET` | `/api/v1/clips` | List the user's temporary clips |
| `POST` | `/api/v1/share` | Get (or create) an item's share token; optionally make it public |
| `GET` | `/api/v1/public/:token` | Public share page data (no auth) |

Auth token is stored in `localStorage` (`sphir_token` + `sphir_uid`) and sent as `Authorization: Bearer <token>` + `uid: <uid>` on every authenticated request.

## Internationalization (i18n)

SphirWeb supports English and Spanish:
- Default language is detected from browser preferences (any `es*` defaults to Spanish, otherwise English).
- User selection (via the visible EN / ES selector in the header, settings, and login) takes effect immediately and is remembered in `localStorage`.
- English is the source and fallback for missing keys.
- User and AI created card content (titles, descriptions, tags, notes, collection names) is never translated, while card types, labels, dates, and UI controls are translated.
- Unit tests run with `npm test` (`node --test`), verifying locale detection rules and key parity between English and Spanish dictionaries.
