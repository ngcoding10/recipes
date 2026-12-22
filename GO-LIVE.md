# Going live: The Pantry on its own domain, with Google AdSense

The code is ready. Ads are off and nothing loads until a publisher ID is set. These are the steps only the owner can do.

## 0. Before you apply: content
AdSense most often turns sites down for "low value content", and this is the real risk here, more than anything technical.
- **The recipes come from other people's Instagram reels.** Each page credits and links the original, but AdSense asks for
  original content. Add what only you can: your own notes from cooking it, changes you made, and your own photos.
- **The pictures are AI-generated**, and the site says so under each one. Replacing them with real photos of the food, even
  for the 20 best recipes, would help more than any other single change (`public/images/<slug>.jpg`, then
  `node scripts/make-thumbs.mjs`).
- **About 550 ingredient pages are short** (roughly 120 to 240 words) and follow one template. If AdSense or Search Console
  calls them thin, set `noindex` on the shortest ones.
- **Ingredient ratings are health claims.** Keep the sources and the "not medical advice" notes; Google's publisher policies
  forbid harmful or misleading health claims.

## Google Search Console
The site can be listed by Google as it is: every page is in the sitemap, has its own address, title and description, and none is
blocked. Search Console makes that faster and shows which searches bring people. Only you can do this part, with your Google account:
1. Open <https://search.google.com/search-console>, choose **URL prefix** and enter `https://ngcoding10.github.io/recipes/` (with the `/` at the end), or the new
   domain once you have one.
2. Under **HTML tag**, copy the code and paste it into `GOOGLE_VERIFICATION` in `src/config/site.ts`, push, wait a minute for the page to be published, and press **Verify**.
3. Under **Sitemaps**, add `sitemap.xml`.
4. Under **URL inspection**, paste the home page and press **Request indexing**. Listing takes from a few days to a few weeks, and
   nobody can promise a position.
Recipe pages carry recipe data, so Search Console also gets a **Recipes** report under Enhancements: check it after a week.

## 1. Domain
1. Buy the domain from any registrar (e.g. Cloudflare, Porkbun, Namecheap).
2. Add these DNS records at the registrar:
   - four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - four `AAAA` records for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - one `CNAME` record for `www` pointing to `ngcoding10.github.io`
3. Change `SITE_URL` in `site.config.mjs` to `https://<your-domain>` (no path) and push. Canonical links, share cards, the
   sitemap, robots.txt and structured data follow it.
4. GitHub: repo Settings → Pages → Custom domain: type the domain, then tick **Enforce HTTPS** once the certificate is ready.
   Verify the domain under your account Settings → Pages too, so no one else can claim it.
5. Sign-in and the AI features use the shared Firebase project `combination-23e84`. Add the new domain (and `www.`) in:
   - Firebase console → Authentication → Settings → **Authorized domains**
   - Google Cloud console → Security → reCAPTCHA → the App Check key → **Domains**
   - the shared backend, [backend-combination](https://github.com/ngcoding10/backend-combination): the `CORS` list in
     `functions/index.js`, then deploy the functions. **Easy to miss:** without it New recipe and
     Delete my Pantry data fail on the new domain.
6. The copy at `ascoding11.github.io/recipes/` is the same build, so set this up only once that copy is not needed or has
   its own build: with a custom domain, links in the copy would point to the root of its address.

## 2. AdSense
1. Sign up at <https://adsense.google.com>. The account holder must be 18 or older (otherwise a parent or guardian signs up).
   Apply with the **own domain**: on `ngcoding10.github.io` every project shares one address, so AdSense would review them
   all as one site, and `ads.txt` is only read at the root of that address.
2. Put the publisher ID in `src/config/ads.ts` (`ADSENSE_CLIENT`) and push. This also publishes `ads.txt` and the
   verification tag.
3. In AdSense → Sites, add the domain and request review. Usually a few days; sometimes 2 to 4 weeks.
4. In AdSense → Privacy & messaging, create the **European regulations** message (required for personalised ads in the EEA,
   the UK and Switzerland) and the **US state regulations** message.
5. After approval, either switch on **Auto ads**, or make Display ad units and add their IDs to `AD_SLOTS` in
   `src/config/ads.ts`. A space with no unit stays empty and takes no room.
