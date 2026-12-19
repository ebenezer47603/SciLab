import { createHash, timingSafeEqual } from 'node:crypto';
import { dbRequest, requireMethod, send } from '../_lib/supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  const { schoolId, accessKey } = req.body || {};
  if (typeof schoolId !== 'string' || typeof accessKey !== 'string' || schoolId.length > 40 || accessKey.length > 100) return send(res, 400, { error: 'Enter a valid School ID and access key.' });
  try {
    const hash = createHash('sha256').update(accessKey).digest('hex');
    const rows = await dbRequest(`schools?school_id=eq.${encodeURIComponent(schoolId)}&select=school_id,plan,status,premium_until,access_key_hash&limit=1`);
    const school = rows?.[0];
    if (!school) return send(res, 404, { error: 'School account not found.' });
    const expected = Buffer.from(school.access_key_hash, 'hex');
    const supplied = Buffer.from(hash, 'hex');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return send(res, 401, { error: 'School ID or access key is incorrect.' });
    const active = school.plan === 'premium' && school.status === 'active' && school.premium_until && new Date(school.premium_until).getTime() > Date.now();
    return send(res, 200, { status: active ? 'premium' : 'free', premiumUntil: active ? school.premium_until : null });
  } catch (error) {
    return send(res, 503, { error: error.message || 'Could not check school licence.' });
  }
}
