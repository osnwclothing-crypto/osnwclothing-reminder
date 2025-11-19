# Production checklist

Use this checklist to verify all components are ready for production deployment.

## Code & Build

- [ ] `npm run lint` passes with no errors
- [ ] `npm run build` completes successfully
- [ ] `npm run scan-secrets` finds no secrets in committed code
- [ ] `npm run smoke` passes (build output verified)
- [ ] All TypeScript files compile without errors
- [ ] No console warnings or errors in production build

## Database & Migrations

- [ ] All migrations in `supabase/migrations/` have been applied to the production Supabase project
- [ ] Verify tables exist: `products`, `orders`, `discounts`, `user_roles`, `ai_sessions`, `contact_messages`, `newsletter_subscribers`
- [ ] Verify RLS is enabled on sensitive tables (`products`, `orders`, `discounts`, `ai_sessions`, `user_roles`)
- [ ] Verify RLS policies exist and are correct:
  - `public.is_admin()` function exists and returns correctly
  - `products` allows public SELECT, admin-only modifications
  - `discounts` allows public SELECT of active discounts, admin-only modifications
  - `orders` allows authenticated users to INSERT their own, admins to SELECT/UPDATE all
  - `ai_sessions` allows authenticated INSERT, admin SELECT
- [ ] Test `reserve_discount` RPC function works with a test call
- [ ] Admin user created and role set in `user_roles` table

## Edge Functions

- [ ] All functions deployed to Supabase:
  - `paystack-init` — order creation + Paystack initialization
  - `paystack-webhook` — payment verification + order status update
  - `on-signup` — role assignment on user creation
  - `get-order-by-reference` — order lookup
  - `ai-chat-therapist` — Noir AI responses
  - `assign-role` — manual role assignment
  - `send-contact-notification` — contact form email
  - `send-newsletter-welcome` — newsletter signup email
- [ ] All functions have required environment variables set in Supabase Dashboard:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` (never in frontend code)
  - `PAYSTACK_SECRET_KEY` (live key, not test)
  - `RESEND_API_KEY`
  - `SIGNUP_WEBHOOK_SECRET`
  - `LOVABLE_API_KEY`
  - `ADMIN_EMAIL`
- [ ] Each function can be called and returns a 200+ response (test with curl or Postman)
- [ ] Functions have error handling for missing env vars (they fail gracefully with clear messages)

## Authentication & Authorization

- [ ] Supabase Auth email provider is enabled
- [ ] Email templates configured (verification, password reset)
- [ ] `AuthContext` on frontend correctly loads user and role
- [ ] Admin dashboard is restricted to users with `role = 'admin'` in `user_roles`
- [ ] `/admin` routes are protected and redirect unauthenticated users to `/auth`
- [ ] User can sign up, verify email, sign in, and sign out
- [ ] `on-signup` webhook is wired and assigns default `customer` role to new users
- [ ] Admin user manually assigned `admin` role can access `/admin`

## Payment (Paystack)

- [ ] Paystack account set up with **live credentials** (not test keys)
- [ ] `PAYSTACK_SECRET_KEY` set to live secret key in Supabase Functions
- [ ] `paystack-init` function can initialize a transaction
- [ ] `paystack-webhook` function verifies webhook signature correctly
- [ ] Test payment flow: checkout → Paystack redirect → webhook → order status updated to `paid`
- [ ] Order confirmation email sent after successful payment

## Email (Resend)

- [ ] Resend account created and API key active
- [ ] `RESEND_API_KEY` set in Supabase Functions
- [ ] Verification email template configured in Resend
- [ ] Test email sending: create user → verification email arrives
- [ ] Order confirmation email arrives after payment
- [ ] Contact form email arrives to `ADMIN_EMAIL`
- [ ] Newsletter welcome email arrives on subscription
- [ ] From address is correctly configured (e.g., `no-reply@osnwclothing.com`)

## Security

- [ ] No service-role keys, API keys, or secrets in GitHub repository
- [ ] `SECURITY.md` reviewed and understood
- [ ] All sensitive operations (order creation, role assignment, payment init) done server-side in Edge Functions
- [ ] Frontend `.env` only contains public keys (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_SUPABASE_FUNCTIONS_URL)
- [ ] Webhook signatures verified (Paystack HMAC, signup webhook secret)
- [ ] Rate limiting considered for public endpoints (optional — can be added in Supabase or via CDN)
- [ ] CORS headers configured correctly in functions (allow origin, required headers)
- [ ] No sensitive data (PII, full addresses) returned to frontend after checkout

## Frontend Features

- [ ] Home page loads products from Supabase
- [ ] Product images display correctly
- [ ] Cart functionality works (add/remove items)
- [ ] Checkout form accepts customer details
- [ ] Discount code input and validation works
- [ ] Discount is applied to total correctly
- [ ] Checkout requires verified email (redirects to `/verify` if needed)
- [ ] Paystack payment modal opens and completes
- [ ] Order confirmation page shows after payment
- [ ] Contact form submits and confirms
- [ ] Newsletter subscription saves and sends welcome email
- [ ] AI Therapist chat works and enforces Ghana hotline numbers

## Admin Dashboard

- [ ] `/admin` accessible only to authenticated admin users
- [ ] Product Manager:
  - [ ] List all products with pagination/search
  - [ ] Create new product with name, price, description, sizes, colors, inventory
  - [ ] Upload product images to storage
  - [ ] Edit existing product
  - [ ] Set primary image and remove individual images
  - [ ] Delete product and associated images
- [ ] Orders Manager:
  - [ ] List orders with search by email
  - [ ] View order detail including items, total, discount applied
  - [ ] Update fulfillment status
- [ ] Discounts Manager:
  - [ ] Create discount code with type (percentage/fixed), amount, expiry, usage limit
  - [ ] Edit discount code
  - [ ] Delete discount code
  - [ ] Validate discount code from checkout

## CI/CD (GitHub Actions)

- [ ] GitHub repository set up with this codebase
- [ ] Secrets configured:
  - [ ] `SUPABASE_ACCESS_TOKEN`
  - [ ] `SUPABASE_PROJECT_REF`
  - [ ] `E2E_FUNCTION_BASE_URL` (optional)
- [ ] CI workflow (`.github/workflows/ci.yml`):
  - [ ] Runs on push to main
  - [ ] Installs deps
  - [ ] Runs secret scan (fails if secrets detected)
  - [ ] Runs lint
  - [ ] Runs build
  - [ ] Runs smoke test
  - [ ] All steps pass
- [ ] Deploy workflow (`.github/workflows/deploy.yml`):
  - [ ] Runs on push to main
  - [ ] Authenticates with Supabase token
  - [ ] Pushes migrations
  - [ ] Deploys functions
  - [ ] Runs post-deploy E2E smoke (if `E2E_FUNCTION_BASE_URL` set)
  - [ ] All steps pass

## Hosting & Domain

- [ ] Frontend deployed to Vercel, Netlify, or your hosting platform
- [ ] Custom domain configured (if applicable)
- [ ] SSL certificate active and auto-renewing
- [ ] Redirects (e.g., www → no-www) configured
- [ ] Environment variables set in hosting platform (`VITE_SUPABASE_URL`, etc.)

## Monitoring & Logging

- [ ] Supabase dashboard monitored for errors in functions
- [ ] GitHub Actions logs reviewed for any deployment warnings
- [ ] Error tracking set up (e.g., Sentry) for frontend errors (optional)
- [ ] Database backup and recovery plan in place

## Testing & Validation

- [ ] Full flow tested end-to-end:
  1. [ ] New user signs up
  2. [ ] User verifies email
  3. [ ] User signs in
  4. [ ] User adds products to cart
  5. [ ] User applies discount code (if available)
  6. [ ] User proceeds to checkout
  7. [ ] User completes Paystack payment
  8. [ ] Webhook processes and marks order as paid
  9. [ ] Order confirmation email sent
  10. [ ] Admin receives notification email
  11. [ ] Admin can view order in Orders Manager
  12. [ ] Admin can update fulfillment status
- [ ] Contact form tested — email arrives
- [ ] Newsletter signup tested — welcome email arrives
- [ ] AI Therapist tested with crisis keywords — hotline appended
- [ ] Product Manager tested — new product created, images uploaded, discount applied

## Post-Deployment (First Week)

- [ ] Monitor error logs daily
- [ ] Verify emails are being sent (check Resend dashboard)
- [ ] Check Paystack webhook logs for any signature mismatches
- [ ] Confirm users can complete the full checkout flow
- [ ] Review RLS policies and adjust if access is denied unexpectedly
- [ ] Set up alerts for function errors in Supabase

## Sign-off

- [ ] All checkboxes above completed
- [ ] Stakeholders tested and approved
- [ ] Ready for production traffic

**Deployment date**: _______________  
**Deployed by**: _______________  
**Sign-off**: _______________