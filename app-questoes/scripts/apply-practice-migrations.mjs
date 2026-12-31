import { readFileSync } from 'node:fs';
import { Pool } from '@neondatabase/serverless';
import { practiceQuestionCount } from '../src/data/practice-bank.mjs';

const connectionString = process.env.PRACTICE_DATABASE_URL;
if (!connectionString) throw new Error('PRACTICE_DATABASE_URL não foi carregada pela Vercel.');

const pool = new Pool({ connectionString });
try {
  for (const file of ['db/practice-additions.sql', 'db/practice-subjects.sql']) {
    console.log(`Aplicando ${file}...`);
    await pool.query(readFileSync(file, 'utf8'));
    console.log(`${file} concluído.`);
  }
  const result = await pool.query(`
    select
      (select count(*) from practice_private.questions) as total,
      (select count(*) from practice_private.question_subjects where subject='inteligencia-artificial') as ia
  `);
  const { total, ia } = result.rows[0];
  if (Number(total) !== practiceQuestionCount || Number(ia) !== 13) throw new Error(`Validação após migração falhou. Total ${total}, IA ${ia}.`);
  console.log(`Validação concluída. ${total} questões e ${ia} de IA/Big Data/ciência de dados.`);
} finally {
  await pool.end();
}
