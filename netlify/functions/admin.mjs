import { createClient } from '@supabase/supabase-js';

const cors = {
  'Access-Control-Allow-Origin': process.env.SITE_ORIGIN || '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json'
};
const reply = (statusCode, body) => ({ statusCode, headers: cors, body: JSON.stringify(body) });

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors, body: '' };
  if (!['GET', 'POST'].includes(event.httpMethod)) return reply(405, { error: 'Method not allowed.' });

  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return reply(500, { error: 'Admin backend is not configured. Add the required Supabase environment variables in Netlify.' });

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return reply(401, { error: 'Sign in is required.' });

  const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const adminClient = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData?.user) return reply(401, { error: 'Your session is invalid or expired. Please sign in again.' });

  const { data: adminRecord, error: adminCheckError } = await adminClient
    .from('admin_users').select('user_id').eq('user_id', authData.user.id).maybeSingle();
  if (adminCheckError) return reply(500, { error: 'Could not verify administrator access.' });
  if (!adminRecord) return reply(403, { error: 'Administrator access is required.' });

  if (event.httpMethod === 'GET') {
    const query = (event.queryStringParameters?.q || '').trim().toLowerCase();
    const { data: profiles, error: profilesError } = await adminClient
      .from('profiles').select('id,username,full_name,plan,status,premium_expires_at,created_at')
      .order('created_at', { ascending: false }).limit(500);
    if (profilesError) return reply(500, { error: 'Could not load user profiles.' });
    const { data: usersData, error: usersError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) return reply(500, { error: 'Could not load account email addresses.' });
    const emailById = new Map((usersData.users || []).map(user => [user.id, user.email || '']));
    const users = (profiles || []).map(profile => ({ ...profile, email: emailById.get(profile.id) || '' }))
      .filter(user => !query || [user.username, user.full_name, user.email, user.id].some(value => (value || '').toLowerCase().includes(query)));
    return reply(200, { users, total: users.length });
  }

  let payload;
  try { payload = JSON.parse(event.body || '{}'); } catch { return reply(400, { error: 'Invalid JSON body.' }); }
  const { userId, action, expiresAt } = payload;
  if (!userId || typeof userId !== 'string' || !['activate_premium', 'remove_premium', 'suspend', 'reactivate'].includes(action)) {
    return reply(400, { error: 'Invalid user or action.' });
  }
  if (userId === authData.user.id && action === 'suspend') return reply(400, { error: 'You cannot suspend your own administrator account.' });

  let update;
  if (action === 'activate_premium') {
    if (expiresAt && (Number.isNaN(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now())) return reply(400, { error: 'Premium expiry must be a future date.' });
    update = { plan: 'premium', premium_expires_at: expiresAt || null };
  } else if (action === 'remove_premium') update = { plan: 'free', premium_expires_at: null };
  else if (action === 'suspend') update = { status: 'suspended' };
  else update = { status: 'active' };

  const { data: changed, error: updateError } = await adminClient.from('profiles').update(update).eq('id', userId)
    .select('id,username,full_name,plan,status,premium_expires_at').maybeSingle();
  if (updateError) return reply(500, { error: 'The account could not be updated.' });
  if (!changed) return reply(404, { error: 'User profile not found.' });
  return reply(200, { success: true, user: changed });
}
