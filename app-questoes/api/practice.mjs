import { database } from '../src/server/practice-database.mjs';
import { createPracticeApi } from '../src/server/practice-api.mjs';

async function sendLink(email, url) {
  const key = process.env.PRACTICE_EMAIL_API_KEY;
  const from = process.env.PRACTICE_EMAIL_FROM;
  const provider = process.env.PRACTICE_EMAIL_PROVIDER;
  if (!key || !from || !['resend', 'brevo'].includes(provider)) throw new Error('email_unconfigured');

  const subject = 'Crie ou redefina sua senha do Banco de Questões';
  const message = `Use o link abaixo para criar ou redefinir sua senha do Banco de Questões de Informática. O link expira em 15 minutos.\n\n${url}\n\nSe você não pediu esse link, pode ignorar esta mensagem.`;
  const resend = provider === 'resend';
  const response = await fetch(resend ? 'https://api.resend.com/emails' : 'https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(resend ? { Authorization: `Bearer ${key}` } : { 'api-key': key }),
    },
    body: JSON.stringify(resend
      ? { from, to: [email], subject, text: message }
      : { sender: { email: from, name: 'Informática para Concurso' }, to: [{ email }], subject, textContent: message }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('email_delivery_failed');
}

const deploymentOrigin = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'https://informaticaparaconcurso.com.br';

export default {
  fetch: createPracticeApi({
    query: (text, params) => database()(text, params),
    origin: process.env.PRACTICE_SITE_ORIGIN ?? deploymentOrigin,
    sendLink,
    emailEnabled: Boolean(process.env.PRACTICE_EMAIL_FROM && process.env.PRACTICE_EMAIL_API_KEY
      && ['brevo', 'resend'].includes(process.env.PRACTICE_EMAIL_PROVIDER)),
    checkoutUrl: process.env.HOTMART_PRACTICE_HOTTOK && process.env.HOTMART_PRACTICE_PRODUCT_ID
      && process.env.HOTMART_PRACTICE_OFFER_CODE ? process.env.PUBLIC_PRACTICE_HOTMART_CHECKOUT_URL : undefined,
  }),
};
