# sagebot

The small server behind the "ask sage" chat on the site. It holds the Anthropic API key (so nobody can copy it from the page), adds my notes and rules to every question, and streams the answer back. It runs for free on Cloudflare Workers.

- `about-sage.md`: everything sagebot knows about me. If it isn't in here, sagebot says it doesn't know.
- `rules.md`: how sagebot answers (first person, short, lowercase, what it won't share, the follow-up questions).
- `worker.js`: the server. It only answers requests from sagepark.design, allows 6 questions a minute per visitor, and caches the notes so each question is cheap.
- `../js/ask.js` and `../css/ask.css`: the chat window on the site.

The chat stays hidden on the site until `ENDPOINT` at the top of `js/ask.js` has the worker's address in it.

These files are public like the rest of the site, so never put anything private in `about-sage.md`.

## Setting it up (once)

1. **Anthropic.** Make an account at console.anthropic.com. Under Billing, add a few dollars of credit. Under Limits, set a monthly spend limit (for example $10), so it can never cost more than that. Under API keys, create a key called "sagebot" and copy it. Don't paste it into any file or chat.
2. **Cloudflare.** Make a free account at dash.cloudflare.com.
3. **Deploy.** In VS Code's terminal, from the top folder of this repo:

   ```bash
   cd chat
   npm install
   npx wrangler login
   npx wrangler deploy
   ```

   The last command prints the worker's address, something like `https://ask-sage.yourname.workers.dev`.
4. **Add the key.** Run this and paste the key when it asks:

   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
5. **Turn the chat on.** Put the address from step 3 in `ENDPOINT` at the top of `js/ask.js`, then commit and push. Once the site updates, "ask sage" shows in the menu bar and "ask sagebot" in the start menu on every page.

## Changing what sagebot knows

Edit `about-sage.md` (or `rules.md`), then from the `chat` folder run `npx wrangler deploy` again. The site itself doesn't need to change.

## Cost

Each answer costs about a cent, so a few hundred questions a month is a few dollars. The spend limit from step 1 is the ceiling. To make it cheaper, change `model` in `worker.js` to a smaller model.

## Trying it on your computer

Serve the site on port 8000 (see the main README), then in another terminal:

```bash
npx wrangler dev --var DEV_ORIGIN:http://localhost:8000
```

That needs the key in a `.dev.vars` file in this folder (`ANTHROPIC_API_KEY=...`). It's ignored by git, so it never gets pushed. Point `ENDPOINT` at `http://localhost:8787` while testing, and put the real address back before you commit.
