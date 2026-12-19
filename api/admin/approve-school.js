import { dbRequest, requireMethod, send } from '../_lib/supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  const adminSecret = process.env.SCILAB_ADMIN_SECRET;
  if (!adminSecret || req.headers['x-scilab-admin-secret'] !== adminSecret) {
    return send(res, 401, { error: 'Administrator authentication failed.' });
  }
  const { schoolId, paymentReference, decision = 'approve' } = req.body || {};
  if (typeof schoolId !== 'string' || typeof paymentReference !== 'string' || !schoolId.trim() || !paymentReference.trim()) {
    return send(res, 400, { error: 'School ID and payment reference are required.' });
  }
  if (!['approve', 'reject'].includes(decision)) return send(res, 400, { error: 'Invalid administrator decision.' });
  try {
    const payments = await dbRequest(`school_payments?school_id=eq.${encodeURIComponent(schoolId)}&payment_reference=eq.${encodeURIComponent(paymentReference)}&status=eq.pending&select=id&limit=1`);
    if (!payments?.length) return send(res, 404, { error: 'No matching pending payment request was found.' });

    if (decision === 'reject') {
      await dbRequest(`school_payments?id=eq.${encodeURIComponent(payments[0].id)}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ status: 'rejected' })
      });
      return send(res, 200, { message: 'Payment request rejected.' });
    }

    const schoolRows = await dbRequest(`schools?school_id=eq.${encodeURIComponent(schoolId)}&select=premium_until&limit=1`);
    if (!schoolRows?.length) return send(res, 404, { error: 'School account not found.' });
    const now = Date.now();
    const existingExpiry = schoolRows[0].premium_until ? new Date(schoolRows[0].premium_until).getTime() : 0;
    const base = Number.isFinite(existingExpiry) ? Math.max(now, existingExpiry) : now;
    const premiumUntil = new Date(base + 30 * 24 * 60 * 60 * 1000).toISOString();

    await dbRequest(`schools?school_id=eq.${encodeURIComponent(schoolId)}`, {
      method: 'PATCH', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ plan: 'premium', status: 'active', premium_until: premiumUntil })
    });
    await dbRequest(`school_payments?id=eq.${encodeURIComponent(payments[0].id)}`, {
      method: 'PATCH', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'verified', verified_at: new Date().toISOString() })
    });
    return send(res, 200, { message: 'Premium activated.', premiumUntil });
  } catch (error) {
    return send(res, 503, { error: error.message || 'Could not process this payment request.' });
  }
}
