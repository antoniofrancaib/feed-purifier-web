# feed.

A collection of reading, research and media for AI, biology and the space between them.

Home contains articles, News follows research and technology developments,
Papers collects primary research, and Topics explains concepts. Video groups
full YouTube videos, courses and podcasts. All five refresh every four days.

This is the public frontend. Library, the curator's feedback, saved items,
reading history and original knowledge archive belong to a separate private
application; direct requests to `/library` redirect there. Public visitors
can browse without an account; this deployment contains no write API.
Reading cards include short descriptions and approximate reading times. The
footer contains GitHub and Archive; source administration and settings stay private.

## Develop

Use Node 22 or later:

```sh
npm ci
npm run build:public
```

Serve `.public-dist/` with the route rewrites in `vercel.json`, or deploy the
repository to Vercel. The deployment does not require secrets or a database.
Change `OWNER_ORIGIN` in `src/feed.js` and the `/library` redirect in
`vercel.json` when adapting it for another curator.

`content/feed/editions/` contains source links and short editorial descriptions.
The public field allowlist lives in `src/feed-catalogue.js`. Source works remain
on their original publishers' websites; no full articles or videos are hosted.

## Licence

Application code is MIT licensed. Linked works belong to their respective
authors. Font licences are in `public/fonts/`; the Full stop mark uses an
outlined Fraunces glyph, with its OFL licence in `public/icon-license.txt`.
