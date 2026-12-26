import { createHash, randomBytes } from 'node:crypto';
import { hashPassword, validPassword, verifyPassword } from './practice-password.mjs';

const PRACTICE_SUBJECTS = new Set([
  'informatica-concursos', 'arquivos', 'hardware', 'sistemas-operacionais',
  'internet-navegacao', 'redes', 'correio-eletronico', 'computacao-nuvem',
  'word-writer', 'excel-calc', 'powerpoint-impress', 'banco-dados-access',
  'office-aplicativos', 'seguranca-informacao', 'inteligencia-artificial',
  'criptomoedas-blockchain',
]);

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const QUESTION_ID = /^[a-z0-9-]{1,140}:[1-9][0-9]{0,3}$/;
const SESSION_AGE = 30 * 86400;
const hash = (token) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');
const normalizedEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export function createPracticeApi({ query, origin, sendLink, emailEnabled = false, checkoutUrl }) {
  const secure = new URL(origin).protocol === 'https:';
  const checkout = URL.canParse(checkoutUrl ?? '') ? new URL(checkoutUrl) : null;
  const checkoutAvailable = checkout?.origin === 'https://pay.hotmart.com'
    && checkout.pathname !== '/' && !checkout.username && !checkout.password;
  const name = secure ? '__Host-practice-session' : 'practice-session';
  const cookie = (value, age) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`;
  const access = async (request) => {
    const pair = request.headers.get('Cookie')?.split(';').map(value => value.trim()).find(value => value.startsWith(`${name}=`));
    const token = pair?.slice(name.length + 1);
    if (!TOKEN.test(token ?? '')) return null;
    const [session] = await query(
      'select email from practice_private.sessions where token_hash=$1 and expires_at > now()', [hash(token)],
    );
    return session ? { email: session.email, token } : null;
  };

  return async (request) => {
    if (request.method !== 'POST') return json({ error: 'method' }, 405, { Allow: 'POST' });
    if (request.headers.get('Origin') !== origin) return json({ error: 'origin' }, 403);
    const size = Number(request.headers.get('Content-Length'));
    if (size > 4096) return json({ error: 'body' }, 413);
    const text = await request.text();
    if (text.length > 4096) return json({ error: 'body' }, 413);
    let input;
    try { input = JSON.parse(text); } catch { return json({ error: 'body' }, 400); }

    try {
      if (input?.action === 'register') {
        if (await access(request)) return json({ error: 'already_signed_in' }, 409);
        const email = normalizedEmail(input.email);
        if (email.length > 254 || !EMAIL.test(email)) return json({ error: 'email' }, 400);
        if (!validPassword(input.password)) return json({ error: 'invalid_password' }, 400);
        const [existing] = await query('select email from practice_private.accounts where email=$1', [email]);
        if (existing) return json({ error: 'account_exists' }, 409);
        const token = newToken();
        const [session] = await query(`
          with account as (
            insert into practice_private.accounts(email,password_hash) values ($1,$2)
            on conflict (email) do nothing returning email
          )
          insert into practice_private.sessions(token_hash,email,expires_at)
          select $3,email,now()+interval '30 days' from account
          returning email
        `, [email, await hashPassword(input.password), hash(token)]);
        return session ? json({ ok: true }, 200, { 'Set-Cookie': cookie(token, SESSION_AGE) })
          : json({ error: 'account_exists' }, 409);
      }

      if (input?.action === 'request-link') {
        if (!emailEnabled) return json({ error: 'email_disabled' }, 503);
        const email = normalizedEmail(input.email);
        if (email.length > 254 || !EMAIL.test(email)) return json({ error: 'email' }, 400);
        const token = newToken();
        const [link] = await query(`
          insert into practice_private.login_links as links(email,token_hash,expires_at)
          select $1,$2,now()+interval '15 minutes' where practice_private.has_access($1)
          on conflict (email) do update set token_hash=excluded.token_hash, expires_at=excluded.expires_at, sent_at=now()
          where links.sent_at <= now()-interval '1 minute'
          returning email
        `, [email, hash(token)]);
        if (link) {
          const target = new URL('/questoes/treinar/', origin);
          target.hash = `acesso=${token}`;
          try {
            await sendLink(email, target.href);
          } catch (error) {
            await query('delete from practice_private.login_links where email=$1 and token_hash=$2', [email, hash(token)]);
            throw error;
          }
        }
        return json({ ok: true });
      }

      if (input?.action === 'redeem') {
        if (typeof input.token !== 'string' || !TOKEN.test(input.token)) return json({ error: 'expired_link' }, 403);
        if (!validPassword(input.password)) return json({ error: 'invalid_password' }, 400);
        const tokenHash = hash(input.token);
        const [valid] = await query(`
          select email from practice_private.login_links
          where token_hash=$1 and expires_at > now() and practice_private.has_access(email)
        `, [tokenHash]);
        if (!valid) return json({ error: 'expired_link' }, 403);
        const sessionToken = newToken();
        const passwordHash = await hashPassword(input.password);
        const [session] = await query(`
          with used as (
            delete from practice_private.login_links
            where token_hash=$1 and expires_at > now() and practice_private.has_access(email)
            returning email
          ), account as (
            insert into practice_private.accounts(email,password_hash)
            select email,$3 from used
            on conflict (email) do update set password_hash=excluded.password_hash
            returning email
          ), attempts as (
            delete from practice_private.login_attempts where email in (select email from used)
          ), cleanup as (
            delete from practice_private.sessions where expires_at <= now() or email in (select email from used)
          )
          insert into practice_private.sessions(token_hash,email,expires_at)
          select $2,email,now()+interval '30 days' from account
          returning email
        `, [tokenHash, hash(sessionToken), passwordHash]);
        return session ? json({ ok: true }, 200, { 'Set-Cookie': cookie(sessionToken, SESSION_AGE) })
          : json({ error: 'expired_link' }, 403);
      }

      if (input?.action === 'login') {
        const email = normalizedEmail(input.email);
        if (email.length > 254 || !EMAIL.test(email) || !validPassword(input.password)) {
          return json({ error: 'credentials' }, 401);
        }
        const [account] = await query(`
          with allowed as (
            insert into practice_private.login_attempts as login(email,attempts,window_started_at)
            select email,1,now() from practice_private.accounts
            where email=$1
            on conflict (email) do update set
              attempts=case when login.window_started_at <= now()-interval '15 minutes' then 1 else login.attempts+1 end,
              window_started_at=case when login.window_started_at <= now()-interval '15 minutes' then now() else login.window_started_at end
            where login.attempts < 8 or login.window_started_at <= now()-interval '15 minutes'
            returning email
          )
          select a.password_hash from practice_private.accounts a join allowed using (email)
        `, [email]);
        if (!account || !await verifyPassword(input.password, account.password_hash)) return json({ error: 'credentials' }, 401);
        const token = newToken();
        const [created] = await query(`
          with reset as (
            delete from practice_private.login_attempts where email=$2
          )
          insert into practice_private.sessions(token_hash,email,expires_at)
          select $1,email,now()+interval '30 days' from practice_private.accounts
          where email=$2 and password_hash=$3
          returning email
        `, [hash(token), email, account.password_hash]);
        return created ? json({ ok: true }, 200, { 'Set-Cookie': cookie(token, SESSION_AGE) })
          : json({ error: 'credentials' }, 401);
      }

      const session = await access(request);
      if (input?.action === 'logout') {
        if (session) await query('delete from practice_private.sessions where token_hash=$1', [hash(session.token)]);
        return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
      }
      if (input?.action === 'dashboard') {
        if (!session) return json({ signedIn: false, hasAccess: false, emailEnabled, checkoutAvailable });
        const [row] = await query('select practice_private.practice_dashboard($1) as result', [session.email]);
        return json({ ...row.result, signedIn: true, email: session.email, emailEnabled, checkoutAvailable });
      }
      if (!session) return json({ error: 'access' }, 403);

      if (input?.action === 'checkout') {
        if (!checkoutAvailable) return json({ error: 'checkout_unavailable' }, 503);
        const [active] = await query('select practice_private.has_access($1) as granted', [session.email]);
        if (active.granted) return json({ error: 'already_purchased' }, 409);
        const [recent] = await query(`
          select id from practice_private.checkout_sessions
          where email=$1 and transaction_code is null and created_at > now()-interval '30 minutes'
          order by created_at desc limit 1
        `, [session.email]);
        const id = recent?.id ?? newToken();
        if (!recent) await query('insert into practice_private.checkout_sessions(id,email) values ($1,$2)', [id, session.email]);
        const destination = new URL(checkout.href);
        destination.searchParams.set('sck', `bq-${id}`);
        destination.searchParams.set('email', session.email);
        return json({ url: destination.href });
      }

      if (input?.action === 'start') {
        const { category, format, size: count, review } = input;
        if ((category !== null && !PRACTICE_SUBJECTS.has(category)) ||
          (format !== null && !['ce', 'mc'].includes(format)) ||
          ![5, 10, 20].includes(count) || typeof review !== 'boolean') return json({ error: 'filters' }, 400);
        const [row] = await query('select practice_private.practice_start($1,$2,$3,$4,$5) as result',
          [session.email, category, format, count, review]);
        return json(row.result);
      }
      if (input?.action === 'answer') {
        if (typeof input.questionId !== 'string' || !QUESTION_ID.test(input.questionId) ||
          !Number.isInteger(input.choice) || input.choice < 0 || input.choice > 5) return json({ error: 'answer' }, 400);
        const [row] = await query('select practice_private.practice_answer($1,$2,$3) as result',
          [session.email, input.questionId, input.choice]);
        return json(row.result);
      }
      return json({ error: 'action' }, 400);
    } catch (error) {
      if (error?.code === '42501') return json({ error: 'access' }, 403);
      if (error?.code === '22023') return json({ error: 'invalid' }, 400);
      return json({ error: 'unavailable' }, 503);
    }
  };
}
