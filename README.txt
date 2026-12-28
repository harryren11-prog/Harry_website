Harry’s Corner

For Cloudflare Workers, put wrangler.jsonc, book.mjs, worker.mjs and the public folder at the top of the Harry_website repository. Replace the old root index.html by moving to this public/index.html layout. Keep private files out of public. Use the Worker name harry-website or match the name to your existing Worker. If you already have a Wrangler configuration, merge these settings into it.

Set the deploy command to npx wrangler deploy and remove any --assets=. override. Leave the build command empty. Commit and push the project files.

Visit /400, /500 and a missing path such as /lost to see the three error pages. Errors generated outside this Worker may show Cloudflare’s own pages. Tap the mug three times on each page.

For a standalone preview open public/index.html. The forecast opens at #forecast. Public HTTP error routing requires hosting.

GUESTBOOK

1. Use the complete project above. The Wrangler configuration binds a SQLite Durable Object named NOTES and creates its storage automatically on deployment. Keep the guestbook-v1 migration in later deployments. If the Worker already has other migrations, preserve them and append this one.
2. In Cloudflare, open Workers & Pages, select harry-website, then Settings > Variables and Secrets > Add. Choose Secret, name it GUESTBOOK_KEY and use a unique random 32-character value from a password manager. Save the value in your password manager. Deploy the change. Do not put this key in GitHub, a URL or the HTML file. Until it is set, the API refuses guestbook requests.
3. Visit /#guestbook on your site. Send a test message. A name is optional. Messages are limited to 400 characters. Approved notes display the name, submission date and note publicly.
4. Visit /#review on the same site. Enter your key, review pending notes, then approve or permanently delete them. Use Published to remove previously approved notes. Use Lock before leaving. The form is accessible by URL, but all review data and actions require the secret. The key is held in page memory until you lock or leave. If the key is exposed, replace it in Cloudflare.
5. Test in a second browser to confirm only approved notes are public. Check the queue regularly. There are no email alerts. Unreviewed messages stay until you act. Pending capacity is 250. The app uses the connection IP briefly in memory to slow repeat submissions, with no IP column in its database. This is basic spam protection, not a comprehensive abuse prevention service.
