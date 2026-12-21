# Chrome Web Store listing

Copy each section into the matching field of the Chrome Web Store developer
dashboard. Every claim here is something the code does; don't add claims it
can't back up.

## Store listing tab

**Name**

FeedFree

**Summary** (the manifest `description`; 127 of 132 characters)

> Hide the endless feed on YouTube, Instagram, X, Reddit, LinkedIn and Facebook. See a quote instead, and keep what you came for.

**Category**

Productivity (subcategory: Workflow & Planning, if offered)

**Language**

English

**Pricing line** (first line of the description, and on your Lemon Squeezy page)

> $2.99 once, 7-day free trial, license key by email.

**Description**

```
$2.99 once, 7-day free trial, license key by email.

FeedFree hides the endless feed on the sites built to keep you scrolling, and
puts a short quote in its place. Search, messages, notifications and anything
you open on purpose keep working. Only the endless scroll goes away.

WHAT IT HIDES
• YouTube: home page recommendations, the Shorts button and Shorts shelves,
  suggested videos beside a video, and suggestions when a video ends
• Instagram: the home feed and Stories tray; opening a story link shows a quote
• X: the home timeline, Trending and the news panel
• Reddit: the home feed, r/all and r/popular (normal subreddits stay)
• LinkedIn: the main feed and the news panel
• Facebook: the News Feed

YOU STAY IN CONTROL
• Switch FeedFree on or off for each site, or everywhere at once
• Need a look? Show feeds for 5, 15 or 60 minutes; they hide again on their own
• Schedule: hide feeds only on the days and hours you choose
• Never hide: list pages that should always show, such as one subreddit
• Optional prompt that asks what you came for, with links to messages, search
  and similar pages
• An animated card where the feed was: 100+ quotes (every one credited), tiny
  challenges, a one-minute breathing exercise or a 20-second eye break
• Finish a challenge for a win and a burst of confetti; build a daily streak
• Save favourite quotes, add your own, or leave an empty space instead
• A count of how many feed pages you dodged today
• Export and import your settings

PRIVATE BY DESIGN
FeedFree hides parts of these pages with CSS on your computer. It doesn't read,
collect or send your posts, messages or browsing, and it has no analytics,
tracking or ads. Your settings stay in your browser. The only thing it ever
sends is your license key, to the seller Lemon Squeezy, to check it's valid.

PRICING
Try everything free for 7 days. After that, FeedFree is a one-time $2.99 payment
through Lemon Squeezy: no subscription. Your license key arrives by email; paste
it into FeedFree's settings. Without a key, after the trial FeedFree stops
hiding feeds and the sites work as normal.

WHEN A SITE CHANGES
Sites change their layout from time to time, and a feed can reappear until
FeedFree is updated. Use Settings → "Something looks broken?" to tell us.

FeedFree isn't affiliated with or endorsed by YouTube, Instagram, X, Reddit,
LinkedIn or Facebook. Names are used only to say which sites it works on.
```

**Graphics**

- Icon: `icons/icon128.png` (already 128×128)
- Small promo tile, 440×280: `store-assets/out/promo-tile.png`
- Screenshots, 1280×800: `store-assets/out/screenshot-1.png` … `screenshot-5.png`

### Screenshots (ready to upload)

Made by `node scripts/make-store-assets.js`, which renders the pages in
`store-assets/` with Chrome. They show FeedFree's real code (content script,
popup, settings) running on a generic demo video site, so no real brand,
account or person appears. Re-run the script after changing the UI.

| #   | Shows                                                                 | Caption                                               |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------- |
| 1   | Demo site before and with FeedFree: feed replaced by an animated card | The feed is gone. Something better is here.           |
| 2   | The popup paused ("Hidden again in 14:55"), feed showing              | Need a look? Show feeds for 5, 15 or 60 minutes.      |
| 3   | A challenge card with a streak                                        | Tiny challenges. Real wins. Daily streaks.            |
| 4   | Settings: schedule (weekdays 09:00–18:00) and never-hide list         | Hide feeds on your schedule. Keep the pages you need. |
| 5   | The intent prompt with quick links                                    | Come for what you need, not what the feed wants.      |

Optional later: screenshots on the real sites from a test account can replace
these. Don't show other people's posts, names or faces in screenshots.

## Privacy practices tab

**Single purpose**

> FeedFree hides the endless feed on six social media sites so people can use
> them without scrolling.

**Permission justifications**

- `storage`: Saves the user's settings, the trial start date, today's count and
  their license status on their computer.
- `alarms`: Ends a "show feeds for N minutes" pause on time, and schedules a
  license check about once a week.
- Host permissions (www.youtube.com, www.instagram.com, x.com, www.reddit.com,
  old.reddit.com, www.linkedin.com, www.facebook.com): The content script hides
  the feed on these sites with CSS. It runs on no other sites.

**Remote code**

> No, I am not using remote code. All JavaScript is in the package.

**Data usage**

Tick **Authentication information** only (the license key is sent to Lemon
Squeezy to validate it). Leave every other type unticked: FeedFree doesn't collect
personally identifiable information, health, financial, personal communications,
location, web history, user activity or website content.

Then tick all three certifications:

- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL**

https://sandeep12a7.github.io/feedfree/privacy.html (published from `site/privacy.html`)

## Before you submit

- [ ] `shared/config.js` filled in; `npm run build` succeeds (it refuses to build with placeholders)
- [ ] `docs/manual-test-checklist.md` passed on the zip you're uploading
- [ ] Privacy policy published, and its [bracketed] items replaced
- [ ] Lemon Squeezy product: price $2.99, license keys on, activation limit set, test purchase and refund tried
- [ ] Support email answers, and its address matches `SUPPORT_EMAIL`
