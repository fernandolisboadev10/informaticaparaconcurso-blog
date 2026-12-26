import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const config = { N: 32768, r: 8, p: 3, maxmem: 48 * 1024 * 1024 };
const FORMAT = /^([a-f0-9]{32}):([a-f0-9]{64})$/;

export function validPassword(password, minimum = 8) {
  return typeof password === 'string' && password.length >= minimum && password.length <= 128;
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const verifier = await derive(password, salt, 32, config);
  return `${salt.toString('hex')}:${verifier.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const match = FORMAT.exec(stored ?? '');
  if (!match) return false;
  const verifier = await derive(password, Buffer.from(match[1], 'hex'), 32, config);
  return timingSafeEqual(verifier, Buffer.from(match[2], 'hex'));
}
