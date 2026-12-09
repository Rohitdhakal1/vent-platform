# Phases – do one at a time, new chat for each

---------------------------------------------------------------
## Phase 0 – Setup + models
1. Create /server: Express + TypeScript + Mongoose, folder structure from AGENTS.md,
   ts-node-dev (or tsx) for dev script. Add cors (credentials true, origin = CLIENT_URL),
   cookie-parser, express.json, errorHandler, asyncHandler, AppError.
2. Create /client: React + Vite + TypeScript + Tailwind + React Router + Axios
   (instance with withCredentials true, baseURL = VITE_API_URL).
3. Create Organization, Event, Registration models exactly as in AGENTS.md, with indexes.
4. MongoDB connection (MONGO_URI) and GET /api/health.
5. .env.example for server and client. Root .gitignore ignores .env and node_modules.

Test: both `npm run dev` start, /api/health returns OK, "MongoDB connected" in terminal.
Commit: chore: setup server and client, add mongoose models

---------------------------------------------------------------
## Phase 1 – Auth
Backend:
- POST /api/auth/signup (multipart): name, email, phone, password, description, optional logo
  (multer memory -> Cloudinary via utils/uploadImage.ts)
- POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me
- Joi: valid email, 10-digit phone, password min 8 chars. Duplicate email -> 409.
Frontend:
- AuthContext, ProtectedRoute, /signup, /login pages
- Empty /dashboard page with navbar: org logo, org name, logout button
- Loading state on buttons, server errors shown under form

Test: signup with logo -> dashboard; refresh stays logged in; logout -> /dashboard redirects
to /login; wrong password shows error; password is hashed in DB.
Commit: feat(auth): org signup, login, logout with JWT cookie

---------------------------------------------------------------
## Phase 2A – Events API
All routes under /api/events with requireAuth:
- POST / : create event (status draft), generate slug, add default landing config with all
  8 section types (visible true, empty data), set seatsLeft = maxCapacity,
  ticket remaining = quantity. Banner + logo upload via multer + Cloudinary.
- GET / : only this org's events
- GET /:id, PUT /:id, DELETE /:id : always query { _id, orgId: req.orgId }, 404 if not found
- PUT /:id/tickets : replace tickets, quantity >= 1, sum of quantities <= maxCapacity,
  quantity cannot go below sold; recompute remaining and seatsLeft
- PATCH /:id/status : { status: draft|published|closed|cancelled }
Joi validation for all.

Test (Postman): create event; login as a SECOND org; GET first org's event id -> must be 404.
Commit: feat(events): event CRUD API with ownership checks

---------------------------------------------------------------
## Phase 2B – Event wizard UI
/events/new – 4-step wizard with progress bar:
1. Basics: name, description, category, mode (online/offline), venue
2. Date & time: date, start time, end time, regStart, regEnd
3. Organizer & media: organizer name/email/phone, banner + logo upload with preview
4. Tickets & capacity: maxCapacity + dynamic ticket rows (name, quantity, add/remove)
Back/Next, validate each step before Next, loading on submit, then go to /events/:id.
Reuse the same wizard for /events/:id/edit (prefilled).
Add an "Events" list page at /events with cards (name, date, status badge).

Test: create event with 3 tickets; edit it; ticket total > capacity shows error.
Commit: feat(events): step-by-step event creation wizard

---------------------------------------------------------------
## Phase 3A – Landing renderer
client/src/components/landing/:
- LandingRenderer.tsx: props { event, landing, tickets, formSlot }.
  Applies theme (primaryColor as CSS variable, fontFamily, light/dark background).
  Renders Hero (banner, logo, name, date, time, venue/online) then visible sections in order.
- One component per section with these data shapes:
  about { text }
  highlights { items: string[] }
  schedule { items: [{ time, title, description }] }
  speakers { items: [{ name, role, photoUrl, bio }] }
  sponsors { items: [{ name, logoUrl, url }] }
  venue { address, mapUrl, notes }
  faq { items: [{ q, a }] }
  contact { email, phone, text }
- Skip sections with empty data.
- Tickets block: each ticket with remaining seats ("12 seats left" / "Sold out"),
  then formSlot below it.
- Load Google Fonts: Inter, Poppins, Playfair Display, Roboto.
Responsive, modern, clean.

Test: temporarily render it with dummy data on a test route, check mobile view.
Commit: feat(landing): section renderer and theme

---------------------------------------------------------------
## Phase 3B – Landing builder
Page /events/:id/landing (3 columns on desktop, stacked on mobile):
- Left: section list with up/down buttons, visible toggle, delete, "Add section" dropdown
- Middle: editor for selected section: title + fields for its data shape;
  list sections have add/remove item rows; image fields upload to Cloudinary
  (add POST /api/uploads/image with requireAuth, returns { url })
- Right/top: theme panel: color picker, font select, light/dark background
- Save: PUT /api/events/:id/landing (owner check, Joi validates section types)
- Preview button: full-screen modal rendering LandingRenderer with current unsaved state
- Show "Unsaved changes" indicator

Test: add/remove/reorder sections, change color + font, preview, save, refresh -> still saved.
Commit: feat(landing): page builder with theme and preview

---------------------------------------------------------------
## Phase 3C – Public page + publish
Backend: GET /api/public/events/:slug (no auth). Only published or closed events.
Return event, landing, tickets (name, remaining, quantity), formFields. Do NOT return orgId
or registration data.
Frontend: route /event/:slug renders LandingRenderer.
- Loading skeleton, "Event not found" page
- Banner "Registrations closed" if status closed, regEnd passed, or seatsLeft = 0
- "Registrations open on <date>" if before regStart
In builder + event page: Publish / Unpublish buttons (PATCH status), show public link
with copy button.

Test: publish, open /event/<slug> in incognito; unpublish -> not found.
Commit: feat(public): published event landing page

---------------------------------------------------------------
## Phase 4A – Form builder
Page /events/:id/form:
- Name, email, phone always present, required and locked
- "Quick add" chips: college/university, course/branch, year of study, company,
  designation, age, gender, address (adds with sensible type)
- "Custom field": label, type (all types from AGENTS.md), required toggle,
  options editor for dropdown/radio/checkbox
- Reorder up/down, delete, edit
- Live preview of the form on the right
- Save: PUT /api/events/:id/form (owner check; Joi: choice fields need >= 1 option)

Test: add each field type, reorder, save, refresh -> still there.
Commit: feat(form): dynamic registration form builder

---------------------------------------------------------------
## Phase 4B – Registration + email
Frontend:
- DynamicForm component renders formFields + ticket picker (hide sold-out tickets)
- Client validation: required, email format, 10-digit phone, number, options
- Used as formSlot on the public page
Backend: POST /api/public/events/:slug/register
- Build Joi schema from event.formFields, validate answers
- Duplicate email for same event -> 409
- Atomic seat reservation exactly as in AGENTS.md; null -> 409 with clear message
- Generate regCode, save Registration (with ticketName); if save fails, undo the $inc
- Send confirmation email (event name, date, time, venue, ticket, regCode), fire-and-forget
Frontend: redirect to /event/:slug/confirmation/:regCode showing details
(add GET /api/public/registrations/:regCode returning only safe fields).

Test: register -> email arrives (check spam); same email again blocked; ticket quantity 1 ->
second registration "sold out"; remove required attr in DevTools -> server rejects;
remaining seats decrease on public page.
Commit: feat(registration): atomic seat reservation and email confirmation

---------------------------------------------------------------
## Phase 5A – Org dashboard
GET /api/dashboard (requireAuth): totalEvents, activeEvents (published), totalRegistrations,
upcoming events, past events, 5 recent registrations with event name. Filter by orgId.
/dashboard: 3 stat cards, upcoming + past lists, recent registrations table,
"Create event" button, empty state with call-to-action when no events.

Test: numbers match the DB; new org sees empty state.
Commit: feat(dashboard): org overview stats

---------------------------------------------------------------
## Phase 5B – Event management + participants
Page /events/:id:
- Stats: total registrations, per-ticket sold/quantity with progress bars, seats left
- Actions: edit details, edit landing page, edit form, edit tickets, publish/unpublish,
  close registrations, cancel event, delete (confirm modal)
- Participants table: GET /api/events/:id/registrations?search=&ticketId=&from=&to=&page=
  (owner check; search name/email/phone, case-insensitive regex with escaped input; 20 per page)
- Click row -> drawer with all answers shown with field labels
- Export: GET /api/events/:id/registrations/export -> CSV with regCode, name, email, phone,
  ticket, registered at, then every form field label as a column

Test: search, filter by ticket and date, open CSV in Excel, delete a test event.
Commit: feat(events): participant management and CSV export

---------------------------------------------------------------
## Phase 6A – Deploy prep
- Seed script (npm run seed): org demo@eventhub.com / Demo@1234 with one published event,
  tickets, form fields, filled landing sections, 5 registrations
- Cookie + CORS settings driven by NODE_ENV and CLIENT_URL
- Server build + start scripts (tsc -> node dist/server.js)
- client/vercel.json with rewrites so React routes work on refresh
- List every env variable for Render (server) and Vercel (client)

Then I deploy manually: server -> Render, client -> Vercel, DB -> MongoDB Atlas.
Commit: chore: deployment config and seed script

---------------------------------------------------------------
## Phase 6B – README
README.md with: overview; tech stack + reasons (MongoDB: landing configs and form answers
differ per event so they are embedded documents; atomic $inc prevents double booking);
local setup steps; env variable table; Mermaid ER diagram of the 3 models; API route list;
test credentials; features completed; features skipped (admin panel, drag-and-drop,
QR ticket, file-upload field); known issues; assumptions (one form per event; name/email/phone
always required; one registration per email per event; times in IST).
Commit: docs: complete README