# Saraini — Village Digital Library Design

## 1. Intent & Why
Saraini is a community digital library built for a village audience across **Hindi, Awadhi, Hinglish, and English**. It is designed to feel welcoming and effortless for everyone—including children, students, middle-aged adults, professionals, elderly residents, and non-readers—by pairing simple navigation with a **Listen (TTS)** experience, digital **Library Cards**, **Reader Groups**, and a zero-cost **free + paid-borrow** model.

## 2. Goals, Non-Goals, and Anti-Goals
### Goals
- **Smooth, mobile-first PWA:** Opens quickly on low-end Android phones and can be installed to the home screen.
- **Language-first discovery:** Instant language switcher (`Hindi`, `Awadhi`, `Hinglish`, `English`) on the home screen.
- **Audience genres:** Dedicated shelves/categories for `Children`, `Students`, `Mid-Age`, `Professionals`, `Elders`, and `General / Others`.
- **Accessibility for non-readers:** Large tap targets, clear icons alongside labels, and a prominent **Listen (TTS)** button next to **Read** on every book.
- **Digital Library Card & 2-ID limit:** Registration requires `Name`, `Father's Name`, `Village Name`, `Phone Number`, and a `4-digit PIN`. At most **2 User IDs** can be created per phone number.
- **Free + Paid Borrow Model:** Free books (especially school/student, children's, and local Awadhi folk content) are open to all; paid books require an active borrow or family borrow pass/wallet credit paid via **UPI**.
- **Reader Groups:** Community chat rooms (e.g., by language or genre) where registered readers can send messages and simple reactions.
- **Reading Analytics:** Track every book open/listen event per user (`user_id`, `book_id`, timestamp, action type) so the admin knows who is reading/listening to what.

### Non-Goals
- **No cloud file uploading (no Cloudflare R2, S3, or UploadThing):** Books are added either as **text/chapters stored in Neon DB** (which enables built-in TTS) or by **pasting a URL** to an external free book/PDF (e.g., Archive.org, NCERT, StoryWeaver, Google Drive public link, or static files in `/public`).
- **No paid SMS OTP or paid payment gateway:** Zero-cost launch using Phone + 4-digit PIN login and UPI QR + UTR/admin verification.

### Anti-Goals
- Cluttered, text-heavy UI that intimidates elders or non-readers.
- Requiring every family member (children or elders) to have their own UPI app or phone number.
- Unbounded accounts per phone number (must strictly enforce max 2 User IDs per phone).

## 3. Constraints
- **Database:** Neon DB (PostgreSQL), already provisioned by the user.
- **Cost:** ₹0/month hosting and services to start (Vercel Free Tier + Neon Free Tier).
- **Storage:** No R2/object-storage upload pipeline; book text lives in Neon DB and PDFs/external books are referenced by URL.
- **TTS:** Browser Web Speech API (`speechSynthesis` with `hi-IN` and `en-IN` voices) for zero-cost audio playback on text-based books. (Books linked only as external websites/scanned PDFs log opens, while text-stored books support full in-app Read + Listen.)

## 4. Approaches Considered
1. **Next.js (App Router) + PWA + Neon DB + Drizzle ORM (Selected)**
   - *Pros:* Single full-stack codebase, instant serverless deployment on Vercel with zero cold-start sleep, mobile-installable PWA, direct Neon Postgres integration.
   - *Cons:* No heavy server-side Python OCR for scanned image PDFs at launch.
   - *Why chosen:* Best balance of zero cost, smooth mobile performance, and simplicity.
2. **Vite + React SPA + Python FastAPI + Neon DB**
   - *Pros:* Python backend makes future OCR easier.
   - *Cons:* Two deployments; free Python hosting sleeps after inactivity (30–50s cold starts).
3. **Django + HTMX + Neon DB**
   - *Pros:* Built-in Django admin panel.
   - *Cons:* Same free-tier cold-start penalty on Python hosts.

## 5. Architecture & Key Decisions

### Database Schema (Neon PostgreSQL via Drizzle ORM)
- `users`: `id` (unique Library Card ID, e.g. `SAR-0001`), `phone`, `pin_hash`, `name`, `father_name`, `village_name`, `role` (`reader` | `admin`), `wallet_balance_inr`, `preferred_language`, `created_at`.
  - *Rule:* Before creating a user, check `COUNT(*) FROM users WHERE phone = ?`. Reject if `>= 2`.
- `books`: `id`, `title`, `author`, `language` (`hindi` | `awadhi` | `hinglish` | `english`), `audience` (`children` | `students` | `mid_age` | `professionals` | `elders` | `other`), `is_free`, `borrow_price_inr`, `borrow_days` (default `7` — *our call*), `source_type` (`text` | `pdf_url` | `external_url`), `content_text` (nullable, used for in-app reader & TTS), `external_url` (nullable), `cover_emoji_or_url`, `created_at`.
- `borrows`: `id`, `user_id`, `book_id`, `paid_inr`, `borrowed_at`, `expires_at`.
- `upi_requests`: `id`, `user_id`, `amount_inr`, `utr_reference`, `status` (`pending` | `approved` | `rejected`), `created_at`, `reviewed_at`.
- `reading_logs`: `id`, `user_id`, `book_id`, `action` (`open` | `listen_tts` | `external_click`), `created_at`.
- `reader_groups`: `id`, `name`, `language`, `description`, `created_at`.
- `group_messages`: `id`, `group_id`, `user_id`, `message_text`, `reaction_counts` (JSONB), `created_at`.

### Core Flows (Our Sensible Defaults)
- **Authentication:** Phone number + 4-digit PIN stored as a salted hash, using an `httpOnly` signed session cookie (`jose`). Since up to 2 users can share one phone number, login asks for Phone + PIN (or selects between the 2 profiles on that phone if they share a phone, then verifies the profile's PIN).
- **Library Card:** Every registered user gets a printable/viewable digital Library Card displaying `Saraini`, their `User ID` (`SAR-XXXX`), `Name`, `S/o or D/o Father's Name`, `Village`, and `Wallet Balance`.
- **Borrowing & UPI Wallet:**
  - Free books open immediately (and log to `reading_logs`).
  - Paid books check for an active `borrows` record (`expires_at > now()`). If none, the user can click **Borrow (₹X for 7 days)** which deducts from their `wallet_balance_inr`.
  - To top up wallet: User scans the admin's static UPI QR / UPI ID, pays (e.g. ₹20, ₹50), enters the 12-digit UTR/reference number, and submits. Admin clicks **Approve** in `/admin` to credit `wallet_balance_inr`.
- **TTS (Listen):** On any book with `content_text`, a large **Listen / सुनो** button uses `window.speechSynthesis` (selecting `hi-IN` for Hindi/Awadhi/Hinglish and `en-IN` for English), with Play/Pause, Speed (`0.8x`, `1x`, `1.2x`), and paragraph highlighting.
- **Reader Groups:** Pre-seeded groups (e.g. *Hindi Readers*, *Awadhi Lok Sahitya*, *Students Corner*, *General*). Users can post messages and tap quick reactions (`👍`, `❤️`, `🙏`), refreshed via clean polling (every 5 seconds when the chat tab is open).
- **Admin Dashboard (`/admin`):** Protected by `role = 'admin'`. Lets the admin:
  1. Add/edit books (paste text for TTS or paste external PDF/website URL).
  2. Approve/reject UPI wallet top-up requests.
  3. View **Reading Logs** (who opened/listened to which book and when).

## 6. Left to the Builder
- Exact visual styling, Tailwind color palette (warm, paper-and-ink library aesthetic with high-contrast accessible buttons), and Devanagari/English typography.
- Seed script with sample books in all 4 languages and all 6 audience genres so the platform is immediately usable on first run.
- PWA manifest and icons.
