# Movie Discovery
## Web Application Development Report

UFCE4W-30-2 | Web Development and User Experience
10 December 2026

## 1. Project overview

Movie Discovery is a web portal for finding films and maintaining a personal viewing library. A visitor can browse popular films, search by title, filter by genre, and paginate results. A registered user can add a film to a private library, assign a viewing status, mark it as a favourite, add a rating, and remove it.

The implementation uses a browser client, a Node.js and Express backend, PostgreSQL, and The Movie Database (TMDB) API. The project is run locally for demonstration. The application code is complete for the main user journeys, while a live TMDB request still requires the account owner’s API Read Access Token.

## 2. Requirements and acceptance

| Requirement | Implementation and evidence |
| --- | --- |
| Frontend and backend | Semantic HTML, responsive CSS and browser JavaScript served by Express; JSON API routes handle application data. |
| Session management | Registration, login, profile and logout use random server-side sessions stored in PostgreSQL and an HttpOnly cookie. |
| External API | Popular, search and genre discovery requests go from Express to TMDB using a backend Bearer token. |
| Database | PostgreSQL stores users, sessions, shared movie records and per-user library entries with foreign keys and constraints. |
| Responsive UX and SEO | CSS grids and breakpoints, labelled forms, page titles, descriptions, Open Graph metadata and keyboard skip links. |

The intended quality targets are predictable validation, clear loading and error messages, keyboard-accessible controls, narrow-screen reflow, parameterised database queries, and keeping provider credentials out of browser code.

## 3. Architecture

The browser talks only to same-origin Express routes for account, profile and library operations. Express validates requests and reads or writes PostgreSQL data. For movie discovery it calls TMDB’s v3 API; the provider token is read from backend/.env and sent in the Authorization header. The browser receives movie JSON and requests poster images from TMDB’s image CDN.

```text
Browser (HTML/CSS/JS) -> Express API -> PostgreSQL
                                  -> TMDB API
```

This separation keeps the TMDB token out of page source and browser requests. The database is the source of truth for user accounts, session expiry, library status, favourites and ratings. A unique constraint on each user/movie pair prevents duplicate library entries.

## 4. Design and implementation choices

Frontend. Plain HTML, CSS and JavaScript were chosen because the coursework needs a compact, demonstrable application without a build step. The home page and catalogue share a movie-card renderer. Search and genre links lead to the catalogue, which provides previous/next pagination. The profile page reads real library data and allows status, rating, favourite and removal changes.

Responsive design and accessibility. Grid and flex layouts reflow at defined viewport breakpoints. Form fields have visible labels, search and feedback areas announce status, poster images have alternative text, and a skip link helps keyboard users reach page content. The intent follows WCAG reflow guidance, which calls for readable content without two-dimensional scrolling at narrow widths [6]. A formal conformance audit has not been performed.

Backend and provider integration. Express 5 provides small, explicit routes and Node’s built-in fetch calls TMDB. The API Read Access Token is used as a Bearer credential, consistent with TMDB’s application authentication documentation [1]. Search terms, page numbers, genre names, movie IDs, ratings and statuses are validated before use. Provider requests have a ten-second timeout. The browser never receives the API token.

Database. PostgreSQL was selected for relational integrity. Foreign keys connect sessions and library entries to their owners, a unique (user_id, movie_id) key prevents duplicates, and status/rating checks constrain stored values. Parameterised queries keep user-controlled values separate from SQL text. The schema setup is repeatable and contains no destructive data-removal statements.

Authentication and security. Passwords are hashed with bcrypt. Login creates a cryptographically random 32-byte session token, stores its expiry in the database, and returns it in an HttpOnly, SameSite=Lax cookie. The cookie is marked Secure in production mode. Logout deletes the session row and clears the cookie. The backend also validates request bodies, caps JSON size, disables the X-Powered-By header, and sends a restrictive Content Security Policy plus anti-framing and MIME-sniffing headers. These choices follow Express and OWASP guidance on input handling and session-cookie protections [3, 4]. Failed-login rate limiting and TLS deployment are not implemented and remain production hardening tasks.

SEO and attribution. Public pages have specific titles and descriptions, semantic headings and Open Graph title/description metadata. Search engines use page titles and may use meta descriptions when forming result links and snippets [5]. The authenticated profile and account forms are marked noindex. No canonical host or sitemap is declared because the site has no deployment domain yet. The footer Credits area contains the TMDB logo and the required non-endorsement notice [2].

## 5. Verification and usability review

| Check | Result |
| --- | --- |
| Automated tests: npm test | 8 passed: cookie parsing; missing token; empty query; unsupported genre; invalid page; and mocked TMDB search URL/Bearer header. |
| Account/session flow | Temporary test account registered (201), logged in (200), loaded profile (200), logged out (200); its database session count was zero afterward and profile returned 401. |
| Personal library | Authenticated API test added a film (201), updated status/favourite/rating to 10.0 (200), listed it, deleted it (204), and verified anonymous access returns 401. Temporary account and movie data were removed. |
| Database and schema | Database health route returned 200. The repeatable schema was applied; existing tables were retained and rating precision was widened to support 10.0. |
| HTTP and page checks | Home and catalogue returned 200. Search/genre routes return 503 without a TMDB token; invalid search, genre and page inputs return 400. CSP and security headers were present. |
| Browser smoke check | The home search navigated to catalogue results for a sample title. With no provider token, the page displayed the configuration message instead of fabricated movie data. |

The browser walkthrough covered a basic discovery task and the unauthenticated library response. This is a scenario-based smoke test, not a study with representative participants. A short user session with three to five target users should be run before submission to observe search, saving a film, changing its status and finding a saved title.

## 6. Limitations and next steps

The machine had no TMDB token in its environment or project configuration when this report was prepared. Consequently, the backend proxy and its Bearer-header behavior were tested with a mocked provider response, but live movie data, poster loading and TMDB rate-limit behavior could not be verified. The remaining setup step is to obtain a TMDB API Read Access Token and place it in backend/.env; that file is Git-ignored. No account or credential was created on the user’s behalf.

Before a public release, configure TLS and a production database user, add login rate limiting and monitoring, review the session-token storage model, run a WCAG-oriented audit at 320 CSS pixels and with keyboard/screen-reader use, and set the deployed canonical URL and sitemap. The local project is ready for demonstration once the owner adds the provider token and starts the server.

## References

- [[1] TMDB, “Application Authentication,” API Read Access Token and Bearer authentication.](https://developer.themoviedb.org/docs/authentication-application)
- [[2] TMDB, “FAQ,” API attribution, logo and disclaimer requirements.](https://developer.themoviedb.org/docs/faq)
- [[3] OWASP, “Session Management Cheat Sheet,” cookie and session-ID guidance.](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [[4] Express.js, “Production Best Practices: Security,” headers, input validation and TLS.](https://expressjs.com/en/advanced/best-practice-security/)
- [[5] Google Search Central, “Influencing Title Links in Google Search.”](https://developers.google.com/search/docs/appearance/title-link)
- [[6] W3C WAI, “Understanding Success Criterion 1.4.10: Reflow.”](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
