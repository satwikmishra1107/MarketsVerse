# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro + React (islands) + TypeScript + Tailwind CSS v4, Astro Node adapter as the backend. Hostinger's own MariaDB database (MySQL-compatible), Better Auth for Google sign-in, uploaded files stored on the Hostinger disk. Resend for email from @marketsverse.in. Tiptap editor in our own /admin panel. Hosted on Hostinger Premium (Node web app, deploy from GitHub); domain marketsverse.in stays on Hostinger.

Hosting limits to respect: app sleeps when idle (cron ping keeps it warm), no always-running workers (use cron + Resend scheduled sends), 120s request limit (batch email sends), no inbound WebSockets.

## Users

Indian retail investors and learners, mostly on mobile, who skim first and then read what interests them. Range from beginners to people already investing who want a clear picture of stocks, macro, earnings and crypto.

## Product Purpose

MarketsVerse is a market newsletter and learning community. It gives readers a calm, clear update on what happened in the markets, and structured courses to grow their financial knowledge. Success in v1 = building an audience; no monetization yet.

## Positioning

Most finance newsletters push content and products at readers. MarketsVerse is a community that cares about the reader's financial growth: it shows alternatives and explains knowledge that exists but is rarely taught carefully, listens to feedback, and is not trying to sell.

## Capabilities and Constraints

**v1 pages:** Home · About / Community (social links) · Courses · Learn · Newsletter · Webinars · Market Mate (coming soon).

- **Home:** a story page, not a content feed. Mission, why we started, values, founders, signposts to other tabs, our promise, closing invite.
- **Learn:** Varsity-style modules (ordered courses) by sector (tech, stock market, crypto, blockchain…), each with ordered chapters. Each sector has its own soft color.
- **Newsletter:** separate tab; dated issues as thumbnail cards with a short excerpt. Opening the tab shows a small skippable email signup popup.
- **Webinars:** upcoming sessions, Google Meet link, email reminder + add-to-calendar.
- **Courses:** course cards with "Notify me when enrollment opens" (no payments in v1).
- **Market Mate:** coming-soon page. Future: mentors, classes, one-to-one sessions (Topmate-style).
- **Account:** sign-in at top right, Google sign-in only in v1.
- **Admin (/admin):** content team writes privately in a rich editor, uploads a cover image, picks Newsletter or a course module, saves as draft/scheduled/published. Publishing is instant.
- English only. Light mode only. No analytics in v1 (Google Search Console only).

**Later (not v1):** role-based access (writer, streaming), Razorpay checkout for courses, email/password + OTP login, paid stock picks with related news emailed, portfolio manager, Market Mate, Hindi, analytics.

## Brand Commitments

- Name: MarketsVerse (matches marketsverse.in). No logo yet: type-based wordmark.
- Voice: warm, clear, trustworthy, community-first; never pushy.
- Feel: relaxing, uncluttered, pleasing. Cream background, deep muted green accent (safety). Warm serif headings with a clean sans for body text. Real photography. Low-to-medium motion.
- References: Zerodha Varsity for structure and simplicity (but not its plain white, under-designed visuals). Not comradeweb-style boldness.

## Evidence on Hand

Content team has launch content (not yet in repo). No founder names, photos, bios, testimonials, or stats provided yet: use clearly marked placeholders and never invent testimonials or numbers. Images must be free-license (Unsplash/Pexels); mark any uncertain image as a placeholder for the user to replace.

## Product Principles

1. Calm over crowded: show one thing at a time; content lives in its own tab.
2. Community over selling: ask for an email only when it helps the reader, and always allow skipping.
3. Clarity first: explain markets the way a patient friend would.
4. Built to grow: v1 stays lean, but leaves room for paid features, roles and the portfolio manager.
