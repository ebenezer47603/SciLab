# SciLab

SciLab is an educational science learning application built with Vite and Three.js.

## School Free and Premium
- SciLab Free remains available without payment.
- SciLab School Premium is RWF 20,000 per school for each 30-day period.
- School registration, licence checks, payment-reference submission, and administrator review are available from `/#school` and `/#school-admin`.
- Premium access is activated only after an administrator independently verifies the payment reference.

## Configure the school service
1. Create a Supabase project.
2. Run `docs/school-licensing-schema.sql` in the Supabase SQL Editor.
3. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SCILAB_ADMIN_SECRET` to Vercel Environment Variables. The service-role key and admin secret must remain server-side.
4. Redeploy the Vercel project.
5. Open `/#school` to register a school and `/#school-admin` to review payment requests.

Detailed instructions and security boundaries are in `docs/SCILAB-SCHOOL-LICENSING.md`.

## Local development
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

This release supports manual payment-reference verification only. It does not process MTN Mobile Money, Airtel Money, or card payments automatically.
