# Event Platform – Agent Instructions

Full-stack app: organizations sign up, create events, build a public landing page,
build a registration form, set ticket categories, collect free registrations, manage participants.

## Stack
- Backend: Node.js, Express, TypeScript, Mongoose (MongoDB), JWT in httpOnly cookie,
  bcrypt, Joi validation, Multer (memory storage) + Cloudinary, Nodemailer (Gmail SMTP)
- Frontend: React + Vite + TypeScript, React Router, Tailwind CSS, Axios (withCredentials: true),
  Context API for auth
- Repo: /server and /client folders

## Backend folder structure
server/src/
  config/        db.ts, cloudinary.ts, mailer.ts
  models/        Organization.ts, Event.ts, Registration.ts
  validators/    Joi schemas
  middlewares/   requireAuth.ts, validate.ts, errorHandler.ts, upload.ts
  services/      business logic only (no req/res)
  controllers/   read req -> call service -> send res
  routes/        express routers
  utils/         slugify.ts, regCode.ts, asyncHandler.ts, AppError.ts, uploadImage.ts
  app.ts, server.ts

## Frontend folder structure
client/src/
  api/ (axios instance + api functions), context/ (AuthContext), components/ (ui, landing, form),
  pages/, routes/ (ProtectedRoute), types/, utils/

## Rules (always follow)
1. Only do the phase/step I ask. Do not edit files from other phases unless needed, and tell me if you do.
2. Always show a short plan (files to create/change) and WAIT for my OK before coding.
3. Security: every org route uses requireAuth (sets req.orgId). Always query events with
   { _id, orgId: req.orgId }, never by _id alone. Not found -> 404.
4. Validate every request body on the server with Joi. Also validate on the client.
5. Never return passwordHash. Never hardcode secrets; use process.env and update .env.example.
6. Every page needs loading state, empty state and clear error messages. Mobile responsive.
7. Do NOT open a browser to test. I test manually. At the end, list what I should test.
8. Keep code simple and readable. I must explain every line in an interview.

## Auth pattern
- Signup: Joi validate -> bcrypt.hash(password, 10) -> save -> jwt.sign({ orgId }) -> set cookie
- Login: find by email -> bcrypt.compare -> jwt.sign -> set cookie
- Cookie "token": httpOnly, 7 days, secure + sameSite 'none' when NODE_ENV=production, else sameSite 'lax'
- requireAuth: read cookie -> jwt.verify -> req.orgId -> else 401
- Routes: POST /api/auth/signup, POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me
- Frontend: AuthContext calls /me on app load; ProtectedRoute redirects to /login
## Models
The 3 models already exist in server/src/models (Organization.ts, Event.ts, Registration.ts).
They are the source of truth. Do NOT rename, add or remove fields without asking me.
Note: passwordHash has select:false -> use .select("+passwordHash") when logging in.

## Key behaviours
- Slug: slugify(name) + '-' + year; if taken add -2, -3...
- Seat reservation must be ATOMIC (no double booking):
  Event.findOneAndUpdate(
    { slug, status: 'published', regStart: { $lte: now }, regEnd: { $gte: now },
      seatsLeft: { $gt: 0 },
      tickets: { $elemMatch: { _id: ticketId, remaining: { $gt: 0 } } } },
    { $inc: { seatsLeft: -1, 'tickets.$.remaining': -1, 'tickets.$.sold': 1 } },
    { new: true })
  null -> 409 "Sold out or registrations closed".
  If saving the Registration fails afterwards, undo the $inc.
- When tickets/capacity are edited: remaining = quantity - sold,
  seatsLeft = maxCapacity - total sold. Never allow quantity < sold.
- Server builds a Joi schema from event.formFields to validate answers.
- Public routes (no auth): GET /api/public/events/:slug, POST /api/public/events/:slug/register.
  Only published/closed events are visible publicly.
- Confirmation email is fire-and-forget (failure is logged, registration still succeeds).