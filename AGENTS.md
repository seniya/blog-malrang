# Static HTML blog

- The site is hand-written HTML in `public/`. Do not add an application framework, JavaScript, a build step, or a database.
- Use semantic HTML and minimal shared CSS in `public/style.css`. Keep Korean text readable with the existing font stack.
- Production uses the existing `malrang-www` Nginx with `deploy/blog.conf`; Caddy handles HTTPS. `compose.yaml` is only a local preview.
- Preserve existing post URLs, attachment URLs, RSS GUIDs, and published content.
- Publish only files intentionally placed in `public/`. Never publish `data/`, `backups/`, `.env`, or private drafts.
- Follow `docs/WRITING.md` for manual publishing and `docs/DEPLOYMENT.md` for server changes and rollback.
- Validate internal links, downloads, XML feeds, HTTP status codes, and mobile layout after relevant changes.
