# OSNW Clothing 2.0 - Pre-Deployment Checklist

## ✅ Development Complete

All features have been implemented and integrated. Use this checklist to ensure everything is configured before going live.

---

## Phase 1: Environment & Secrets

- [ ] Create `.env.local` with all required variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_SUPABASE_FUNCTIONS_URL`
  - `VITE_PAYSTACK_PUBLIC_KEY`
  - `PAYSTACK_SECRET_KEY` (server-only)
  - `RESEND_API_KEY` (server-only)
  - `SUPABASE_SERVICE_ROLE` (for edge functions)

- [ ] Verify all env vars are correctly formatted and accessible

---

## Phase 2: Supabase Setup

- [ ] Create Supabase project (https://supabase.com)
- [ ] Run `scripts/supabase/001_create_tables.sql` in SQL Editor
- [ ] Run `scripts/supabase/002_rls_policies.sql` in SQL Editor
- [ ] Verify all tables exist:
  - `products`, `orders`, `discounts`, `contact_messages`
  - `newsletter_subscribers`, `user_roles`
  - `limited_drops`, `limited_drop_products`
- [ ] Enable email authentication in Auth > Providers
- [ ] Configure email redirect URLs
- [ ] Get API keys from Settings > API
- [ ] Test database connection locally

---

## Phase 3: Edge Functions

- [ ] Install Supabase CLI: `npm install -g supabase`
- [ ] Login: `supabase login`
- [ ] Link project: `supabase link --project-ref <your-ref>`
- [ ] Deploy all functions:
  ```bash
  supabase functions deploy resend-email-helper
  supabase functions deploy send-verification-email
  supabase functions deploy assign-role
  supabase functions deploy checkout-payment
  supabase functions deploy paystack-webhook
  supabase functions deploy get-order-by-reference
  supabase functions deploy noir-chat
  ```
- [ ] Verify all functions are active: `supabase functions list`
- [ ] Test function invocation locally (optional)

---

## Phase 4: Paystack Integration

- [ ] Create Paystack account (https://paystack.com)
- [ ] Complete KYC verification
- [ ] Get API keys from Settings > API Keys
- [ ] Add webhook in Paystack Dashboard:
  - URL: `{your-domain}/api/webhooks/paystack`
  - Events: `charge.success`, `charge.failed`
- [ ] Store `VITE_PAYSTACK_PUBLIC_KEY` (frontend)
- [ ] Store `PAYSTACK_SECRET_KEY` (backend/env)
- [ ] Test payment flow in development

---

## Phase 5: Email Setup (Resend)

- [ ] Create Resend account (https://resend.com)
- [ ] Verify domain ownership
- [ ] Get API key from Settings
- [ ] Store `RESEND_API_KEY` in environment
- [ ] Implement email send logic in `resend-email-helper` function
- [ ] Create email templates for:
  - Verification email
  - Order confirmation
  - Admin notification
  - Newsletter welcome (optional)
- [ ] Test email sending

---

## Phase 6: Admin Setup

- [ ] Login to your app
- [ ] Get your user UUID from Supabase > Auth > Users
- [ ] Run SQL to assign admin role:
  ```sql
  INSERT INTO user_roles (user_id, role)
  VALUES ('your-user-uuid', 'admin')
  ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
  ```
- [ ] Verify `/admin` page is accessible
- [ ] Verify all admin tabs load (Products, Orders, Discounts, Drops)

---

## Phase 7: Content Setup

- [ ] Create sample products in Admin > Products
- [ ] Create sample discount codes in Admin > Discounts
- [ ] Create a sample limited drop in Admin > Drops
- [ ] Add products to the drop
- [ ] Test all three drop modes:
  - Pre-launch (countdown to release)
  - Live (countdown to end)
  - Post-drop (hidden after end)

---

## Phase 8: Testing

### Auth Flow
- [ ] Sign up with new email
- [ ] Receive verification email
- [ ] Verify email successfully
- [ ] Login with verified account
- [ ] Password reset flow works
- [ ] Logout works

### Shopping
- [ ] Browse products
- [ ] Add products to cart
- [ ] View cart
- [ ] Apply discount code
- [ ] Single discount enforced (no stacking)
- [ ] Expired discounts rejected
- [ ] Inactive discounts rejected

### Checkout
- [ ] Checkout requires login & verified email
- [ ] Submit order form
- [ ] Order created in DB
- [ ] Redirect to Paystack
- [ ] Complete payment
- [ ] Return to order confirmation
- [ ] Order marked as paid in DB
- [ ] Limited drop inventory decreased
- [ ] Confirmation email sent

### Admin
- [ ] Create, edit, delete products
- [ ] Create, edit, delete discounts
- [ ] Toggle discount active status
- [ ] Create, edit, delete limited drops
- [ ] Add/remove products from drops
- [ ] View all orders
- [ ] View contact messages
- [ ] View newsletter subscribers

### Limited Drops
- [ ] Pre-launch countdown displays correctly
- [ ] Google Calendar button opens calendar
- [ ] Apple Calendar button downloads .ics file
- [ ] Live drop shows real-time countdown
- [ ] "Ends in" timer updates every second
- [ ] Units produced & left display
- [ ] Sold out when units_left = 0
- [ ] Post-drop is hidden automatically

### AI Therapist (Noir)
- [ ] Chat interface loads
- [ ] Send message
- [ ] Receive empathetic response
- [ ] Ghana hotlines displayed
- [ ] Crisis resources section works
- [ ] Country selector works
- [ ] Chat history persists (localStorage)
- [ ] Clear history works

### Responsiveness
- [ ] Mobile (320px) layout correct
- [ ] Tablet (768px) layout correct
- [ ] Desktop (1920px) layout correct
- [ ] All buttons clickable on mobile
- [ ] Forms properly sized on all devices
- [ ] Navigation responsive
- [ ] Images scale properly

### Performance
- [ ] Pages load < 3 seconds
- [ ] Images optimized
- [ ] No console errors
- [ ] Network requests reasonable

---

## Phase 9: Production Deployment

### Frontend
- [ ] Build locally: `npm run build`
- [ ] Verify build succeeds with no errors
- [ ] Test build output locally: `npm run preview`
- [ ] Deploy to Vercel/Netlify/your host
- [ ] Set environment variables in deployment platform
- [ ] Verify domain SSL certificate
- [ ] Test all routes on production domain

### Database
- [ ] Enable automated backups in Supabase
- [ ] Set backup frequency (daily/weekly)
- [ ] Enable Point-in-Time Recovery
- [ ] Configure connection limits
- [ ] Enable query logging if needed

### Monitoring
- [ ] Set up error tracking (Sentry/similar)
- [ ] Enable analytics
- [ ] Monitor Supabase usage & costs
- [ ] Set up alerts for critical issues

---

## Phase 10: Post-Launch

- [ ] Monitor for errors in first 24 hours
- [ ] Check email delivery
- [ ] Verify payments processing correctly
- [ ] Monitor database performance
- [ ] Check for CORS or security issues
- [ ] Gather feedback from initial users
- [ ] Document any issues found

---

## Troubleshooting Reference

### Issue: Email not sending
**Solution:**
- Verify `RESEND_API_KEY` is set
- Check Resend dashboard for errors
- Verify domain is verified in Resend
- Check email templates are created

### Issue: Paystack payment fails
**Solution:**
- Verify API keys in env
- Check webhook URL is accessible
- Review Paystack logs for errors
- Test with Paystack test keys first

### Issue: Edge functions not working
**Solution:**
- Run `supabase functions serve` locally
- Check function logs: `supabase functions get-logs function-name`
- Verify environment variables are passed
- Check for TypeScript errors

### Issue: CORS errors
**Solution:**
- Verify Supabase CORS is auto-configured
- Check frontend domain in Supabase settings
- Verify API calls use correct URL

### Issue: Users can't verify email
**Solution:**
- Check email redirect URL in Auth settings
- Verify Resend is actually sending emails
- Check spam folder
- Test email sending from edge function directly

---

## Final Sign-Off

Before marking as complete:

- [ ] All tests pass
- [ ] No critical errors in logs
- [ ] Performance acceptable
- [ ] Security review complete
- [ ] Documentation updated
- [ ] Team trained on admin features
- [ ] Backup strategy in place
- [ ] Monitoring active

---

**Status:** Ready for Production  
**Last Updated:** November 15, 2025  
**Checked By:** _______________  
**Date:** _______________
