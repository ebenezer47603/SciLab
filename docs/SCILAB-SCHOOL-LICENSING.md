# SciLab School monthly licensing and administration

## School plan
- Free access remains available without payment.
- School Premium costs RWF 20,000 per 30-day billing period.
- Premium is activated only after an administrator independently verifies the payment reference.
- Expired, pending, or rejected subscriptions remain on Free. School records are retained.
- Renewals extend from the later of the current expiry date or the time of approval, so early renewal does not remove remaining paid time.

## Database and deployment setup
1. Create a Supabase project under an authorised adult/organisation account.
2. Open the Supabase SQL Editor and run `docs/school-licensing-schema.sql`.
3. In Vercel Project Settings -> Environment Variables, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SCILAB_ADMIN_SECRET` (generate a long random value; do not commit it or put it in client code)
4. Redeploy the Vercel project after adding the variables.

The Supabase service-role key is server-only. Row Level Security is enabled and no public table policies are created. Browser requests go through the Vercel API routes.

## School workflow
1. Register from `/#school`.
2. Save the one-time School ID and private access key securely with the school administrator.
3. The school pays RWF 20,000 using the official payment instructions supplied by SciLab administration.
4. Submit the payment reference from the School Portal.
5. Premium remains inactive until the administrator verifies the receipt and approves the request.
6. The school checks its licence from the School Portal. The Premium laboratory checks the licence again with the server when opened.

## Administrator workflow
1. Open `/#school-admin`.
2. Enter the `SCILAB_ADMIN_SECRET` value. The page does not save it to local storage.
3. Review each pending payment reference against the official payment receipt or provider record.
4. Select Approve only after the funds have been independently confirmed, or Reject if the reference is invalid.

The dashboard calls `GET /api/admin/payments` and `POST /api/admin/approve-school`. Both require the `x-scilab-admin-secret` header and the server-side secret. Protect the Vercel deployment with the platform's access controls as an additional safeguard.

## Payment boundary
This release uses manual payment-reference verification. It does not collect money and does not integrate MTN Mobile Money, Airtel Money, or card processing. Do not accept real payments until an authorised adult or organisation has configured the official payment channel and the deployment has been tested.

## Production security note
The current Premium route checks licence status through the server before showing the lab. However, the Three.js client code is still delivered to the browser, so this is an access-control gate for the app experience, not DRM. Any future premium-only data, assessments, or downloadable content must be served through authenticated server endpoints that verify the licence on every request. For stronger administrator authentication, replace the shared secret with individual Supabase Auth administrator accounts and role-based access.
