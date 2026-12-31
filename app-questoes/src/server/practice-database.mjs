import { neon } from '@neondatabase/serverless';

let query;

export function database() {
  const url = process.env.PRACTICE_DATABASE_URL;
  if (!url) throw new Error('practice_database_unconfigured');
  query ??= neon(url).query;
  return query;
}
