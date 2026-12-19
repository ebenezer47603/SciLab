import { dbRequest, requireMethod, send } from '../_lib/supabase.js';

function authorised(req) {
  const secret = process.env.SCILAB_ADMIN_SECRET;
  return Boolean(secret && req.headers['x-scilab-admin-secret'] === secret);
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'GET')) return;
  if (!authorised(req)) return send(res, 401, { error: 'Administrator authentication failed.' });
  try {
    const payments = await dbRequest('school_payments?status=eq.pending&select=id,school_id,payment_reference,amount_rwf,status,created_at&order=created_at.asc&limit=500');
    const schools = await dbRequest('schools?select=school_id,school_name,district,official_email,plan,status,premium_until&limit=2000');
    const byId = new Map((schools || []).map(s => [s.school_id, s]));
    const rows = (payments || []).map(p => ({ ...p, school: byId.get(p.school_id) || null }));
    return send(res, 200, { payments: rows });
  } catch (error) {
    return send(res, 503, { error: error.message || 'Could not load pending payments.' });
  }
}
