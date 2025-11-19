# OSNW Clothing - Supabase & Cloud Deployment Guide

This guide covers setting up the OSNW Clothing e-commerce system with Supabase, Paystack, and Resend for a fully functional cloud-based e-commerce platform.

## Prerequisites

- Supabase account (https://supabase.com)
- Paystack account (https://paystack.com)
- Resend account (https://resend.com) for email delivery
- Node.js 18+ and npm/bun

---

## Part 1: Supabase Setup

### 1.1 Create a Supabase Project

1. Go to https://supabase.com and create a new project
2. Choose a project name and password
3. Select your region (closest to your target audience)
4. Wait for the project to initialize

### 1.2 Run Database Migrations

1. In the Supabase dashboard, go to **SQL Editor**
2. Create a new query and copy the contents of `scripts/supabase/001_create_tables.sql`
3. Run the migration
4. Create another query with contents of `scripts/supabase/002_rls_policies.sql` and run it

This will create all required tables:
- `products`
- `orders`
- `discounts`
- `contact_messages`
- `newsletter_subscribers`
- `user_roles`
- `limited_drops`
- `limited_drop_products`

### 1.3 Enable Row Level Security (RLS)

RLS policies are automatically applied by the migration scripts. Verify in **Authentication > Policies** that the following are enabled:
- Public can read: `products`, `limited_drops`, `limited_drop_products`
- Users can only access their own `orders`

### 1.4 Set Up Authentication

1. Go to **Authentication > Providers**
2. Ensure "Email" is enabled
3. Configure email redirects:
   - Confirmation email: `{your-domain}/verify`
   - Password recovery: `{your-domain}/auth?type=recovery`

### 1.5 Get Your API Keys

1. Go to **Settings > API**
2. Copy and save:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` → `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `service_role secret` → `SUPABASE_SERVICE_ROLE` (server-only)

---

## Part 2: Environment Variables

Create a `.env.local` file in the project root with:

```env
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...your-anon-key...
VITE_SUPABASE_FUNCTIONS_URL=https://your-project.supabase.co/functions/v1
SUPABASE_SERVICE_ROLE=eyJ...your-service-role-key... (for edge functions only)

# Paystack
VITE_PAYSTACK_PUBLIC_KEY=pk_live_your_public_key_here
PAYSTACK_SECRET_KEY=sk_live_your_secret_key_here (server-only)

# Resend
RESEND_API_KEY=re_your_resend_api_key_here (server-only)

# App
VITE_APP_NAME=OSNW Clothing
VITE_APP_URL=https://your-domain.com
```

---

## Part 3: Paystack Integration

### 3.1 Set Up Paystack Account

1. Go to https://paystack.com and sign up
2. Complete KYC verification
3. Get your API keys:
   - Public Key (for frontend): Settings > API Keys
   - Secret Key (for backend): Settings > API Keys

### 3.2 Configure Webhook

1. In Paystack Dashboard → Settings → Webhooks
2. Add webhook URL: `{your-domain}/api/webhooks/paystack`
3. Select events: `charge.success`, `charge.failed`

### 3.3 Edge Function: checkout-payment

This function initializes a Paystack payment and creates a pending order.

**Location:** `supabase/functions/checkout-payment/index.ts`

- Receives: customer details, cart items, total
- Creates pending order in DB
- Initializes Paystack transaction
- Returns payment URL for redirect

### 3.4 Edge Function: paystack-webhook

This function handles Paystack payment callbacks.

**Location:** `supabase/functions/paystack-webhook/index.ts`

- Receives: Paystack event webhook
- Verifies payment status
- Updates order to `paid`
- Decrements limited drop inventory if applicable
- Triggers receipt/confirmation emails

---

## Part 4: Email Setup (Resend)

### 4.1 Create Resend Account

1. Go to https://resend.com
2. Create an account and verify your domain
3. Get API key from settings

### 4.2 Edge Function: resend-email-helper

This shared function sends transactional emails.

**Location:** `supabase/functions/resend-email-helper/index.ts`

Sends:
- Verification emails (signup)
- Order confirmations (checkout)
- Admin notifications (new orders)
- Newsletter confirmations

### 4.3 Configure Email Templates

Add email templates in Resend dashboard:
- Welcome email
- Order confirmation
- Admin notification
- Password reset

---

## Part 5: Edge Functions Deployment

### 5.1 Initialize Supabase CLI

```bash
npm install -g supabase
supabase login
supabase link --project-ref your-project-ref
```

### 5.2 Deploy Edge Functions

```bash
supabase functions deploy resend-email-helper
supabase functions deploy send-verification-email
supabase functions deploy assign-role
supabase functions deploy checkout-payment
supabase functions deploy paystack-webhook
supabase functions deploy get-order-by-reference
supabase functions deploy noir-chat
```

### 5.3 Verify Deployments

```bash
supabase functions list
```

All functions should show as `"active": true`

---

## Part 6: Limited Edition Drops

### 6.1 Admin Setup

Limited drops are managed via the Admin Dashboard at `/admin`:

1. Navigate to **Drops** tab
2. Click **Create New Limited Drop**
3. Fill in:
   - Title: e.g., "Summer Collection 2024"
   - Description: Drop details
   - Release Date: When the drop goes live
   - End Date: When the drop closes

### 6.2 Add Products to Drop

Via SQL or programmatically insert into `limited_drop_products`:

```sql
INSERT INTO limited_drop_products (drop_id, product_id, units_produced, units_left)
VALUES (drop_uuid, product_uuid, 100, 100);
```

### 6.3 Frontend Display

The Limited Drops Section automatically:
- Shows pre-launch countdown with "Save the Date" buttons (Google/Apple Calendar)
- Shows live drop with real-time countdown and "Ends in" timer
- Shows sold-out status when `units_left = 0`
- Hides past drops automatically

---

## Part 7: Discount System

### 7.1 Create Discount Codes

Via Admin Dashboard → **Discounts**:

1. Enter code (e.g., `SUMMER20`)
2. Set value (e.g., 20)
3. Choose type: `fixed` (₦) or `percent` (%)
4. Optional: Set expiry date
5. Click **Create Discount**

### 7.2 Validate at Checkout

Checkout automatically:
- Validates discount code
- Checks expiry and active status
- Prevents discount stacking (one per order)
- Calculates discounted total
- Passes discount info to order

---

## Part 8: Noir AI Therapist

### 8.1 Edge Function: noir-chat

**Location:** `supabase/functions/noir-chat/index.ts`

- Receives: user message
- Replies empathetically as "Noir"
- Returns Ghana-only hotline numbers
- No medical diagnoses (supportive only)

### 8.2 Frontend

AITherapist page (`/ai-therapist`):
- Real-time chat interface
- Crisis resources with Ghana hotlines
- Local chat history (localStorage)
- Responsive design

---

## Part 9: Admin Dashboard

Access at `/admin` (requires `admin` role in `user_roles` table).

**Tabs:**
1. **Products** - Create, edit, delete products
2. **Orders** - View orders, update fulfillment
3. **Discounts** - Manage discount codes
4. **Drops** - Create/edit limited edition drops
5. **Newsletter** - View subscriber list
6. **Contact Messages** - View contact form submissions

### 9.1 Assign Admin Role

To make a user admin, run:

```sql
INSERT INTO user_roles (user_id, role)
VALUES ('user-uuid', 'admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
```

Get user UUID from Auth → Users in Supabase dashboard.

---

## Part 10: Deployment (Production)

### 10.1 Frontend Deployment

Deploy to Vercel, Netlify, or your preferred host:

```bash
# Build
npm run build

# Deploy (Vercel)
vercel --prod
```

### 10.2 Environment Variables

Set all `.env.local` vars in your deployment platform's secrets:
- Vercel: Project Settings > Environment Variables
- Netlify: Site Settings > Build & Deploy > Environment

### 10.3 Database Backups

Enable automated backups in Supabase Dashboard:
- Settings > Backups > Enable Point-in-Time Recovery

### 10.4 Monitor & Scale

Monitor in Supabase Dashboard:
- Database: Storage, connections, performance
- Auth: Users, verification rates
- Edge Functions: Invocations, errors, latency

---

## Part 11: Testing Checklist

- [ ] Sign up and verify email works
- [ ] Apply discount code at checkout
- [ ] Complete payment via Paystack
- [ ] Verify order creation and email receipt
- [ ] Check limited drops countdown displays
- [ ] Test admin dashboard (create product, discount)
- [ ] Test AI Therapist with Ghana hotlines
- [ ] Test newsletter signup
- [ ] Test contact form
- [ ] Mobile responsiveness

---

## Troubleshooting

### Edge Functions Not Working

```bash
supabase functions serve
# Test locally before deploying
```

### Paystack Payment Fails

- Verify API keys in `.env.local`
- Check webhook URL in Paystack dashboard
- Review Paystack logs for specific errors

### Emails Not Sending

- Verify Resend API key
- Check email templates in Resend dashboard
- Verify domain ownership in Resend

### CORS Issues

If frontend can't reach Supabase:
- Verify `VITE_SUPABASE_URL` is correct
- Check Supabase CORS settings (usually auto-configured)

---

## Support

For issues:
1. Check Supabase logs: Dashboard > Logs
2. Check Edge Function logs: `supabase functions get-logs`
3. Review browser console for client-side errors
4. Contact Supabase/Paystack/Resend support

---

**Last Updated:** November 2025  
**OSNW Clothing Version:** 2.0  
**Status:** Production Ready
