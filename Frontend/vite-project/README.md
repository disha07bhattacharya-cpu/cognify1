# Cognify frontend

Responsive React frontend for the Cognify learning platform. It integrates
authentication and account management, public course browsing, student
enrollment and lessons, course progress, notes, quizzes, instructor dashboards,
course/video management, and payment-order creation.

## Run locally

Configure `Backend/.env` with a working `MONGO_URI` and `JWT_SECRET` (see
`Backend/.env.example`), then start the backend from `Backend` with
`npm run dev`. Start the frontend from this directory with `npm run dev`. Vite
proxies `/api` requests to `http://localhost:7500` during development.

The public catalog only returns published courses. Create courses through the
instructor account and publish them before they appear publicly. Signup offers
student and instructor account types; admin accounts cannot be created through
public signup. Video uploads also require Cloudinary credentials.

The backend currently creates Razorpay orders but does not expose a checkout
verification or paid-enrollment endpoint, so paid-course enrollment cannot be
completed from the frontend alone.

To use a separately hosted API, set `VITE_API_URL` to its base URL before
building or starting Vite.
