import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { dbRequest, requireMethod, send } from '../_lib/supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  const { schoolName, district, email, contactName } = req.body || {};
  if (![schoolName, district, email, contactName].every(v => typeof v === 'string' && v.trim())) {
    return send(res, 400, { error: 'Please complete all school registration fields.' });
  }
  if (schoolName.length > 140 || district.length > 90 || email.length > 160 || contactName.length > 100 || !/^\S+@\S+\.\S+$/.test(email)) {
    return send(res, 400, { error: 'Please check the school details and email address.' });
  }
  try {
    const schoolId = `SCL-${randomUUID().slice(0, 8).toUpperCase()}`;
    const accessKey = randomBytes(24).toString('base64url');
    const accessKeyHash = createHash('sha256').update(accessKey).digest('hex');
    await dbRequest('schools', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ school_id: schoolId, school_name: schoolName.trim(), district: district.trim(), official_email: email.trim().toLowerCase(), contact_name: contactName.trim(), access_key_hash: accessKeyHash, plan: 'free', status: 'pending' })
    });
    return send(res, 201, { schoolId, accessKey, message: 'School registration received. Keep the access key private.' });
  } catch (error) {
    return send(res, 503, { error: error.message || 'School registration is temporarily unavailable.' });
  }
}
