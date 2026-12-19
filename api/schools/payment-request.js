import { createHash, timingSafeEqual, randomUUID } from 'node:crypto';
import { dbRequest, requireMethod, send } from '../_lib/supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  const { schoolId, accessKey, paymentReference } = req.body || {};
  if (![schoolId, accessKey, paymentReference].every(v => typeof v === 'string' && v.trim()) || paymentReference.length > 120) return send(res, 400, { error: 'Enter your school credentials and payment reference.' });
  try {
    const rows = await dbRequest(`schools?school_id=eq.${encodeURIComponent(schoolId)}&select=id,school_id,access_key_hash&limit=1`);
    const school = rows?.[0];
    if (!school) return send(res, 404, { error: 'School account not found.' });
    const expected = Buffer.from(school.access_key_hash, 'hex');
    const supplied = Buffer.from(createHash('sha256').update(accessKey).digest('hex'), 'hex');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return send(res, 401, { error: 'School ID or access key is incorrect.' });
    await dbRequest('school_payments', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ request_id: randomUUID(), school_id: school.school_id, payment_reference: paymentReference.trim(), amount_rwf: 20000, status: 'pending' }) });
    return send(res, 201, { message: 'Payment reference submitted for administrator verification. Premium is not active until verified.' });
  } catch (error) { return send(res, 503, { error: error.message || 'Could not submit payment reference.' }); }
}
