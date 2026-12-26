import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { collectPracticeQuestions, practiceQuestionCount } from '../src/data/practice-bank.mjs';

const destination = process.argv[2];
if (!destination) throw new Error('Uso: node scripts/export-practice-bank.mjs <arquivo-sql>');
const quizzesDir = new URL('../src/data/quizzes/', import.meta.url);
const postsDir = new URL('../src/content/blog/', import.meta.url);
const quizzes = Object.fromEntries(readdirSync(quizzesDir).filter(file => file.endsWith('.json')).sort().map(file =>
  [file.slice(0, -5), JSON.parse(readFileSync(new URL(file, quizzesDir), 'utf8'))]));
const posts = readdirSync(postsDir).filter(file => file.endsWith('.md')).flatMap(file => {
  const { frontmatter } = parseFrontmatter(readFileSync(new URL(file, postsDir), 'utf8'));
  return !frontmatter.draft && new Date(frontmatter.date).getTime() <= Date.now()
    ? [{ id: file.slice(0, -3), data: frontmatter }]
    : [];
});

const rows = collectPracticeQuestions(quizzes, posts).map(({ id, title, href, category, question }) => {
  // Quatro itens antigos do LibreOffice registram Certo/Errado como múltipla escolha.
  const legacy = question.type === 'mc' && question.options?.length === 2
    && ['CERTO', 'ERRADO'].includes(question.answer);
  const format = legacy ? 'ce' : question.type;
  const answer = legacy ? question.answer[0] : question.answer;
  const options = format === 'ce' ? ['Certo', 'Errado'] : question.options;
  const correctIndex = (format === 'ce' ? ['C', 'E'] : ['A', 'B', 'C', 'D', 'E', 'F']).indexOf(answer);
  if (!options?.[correctIndex] || !question.text.trim()) throw new Error(`Questão inválida: ${id}`);
  return {
    id, category, title, href, format, prompt: question.text, options,
    correct_index: correctIndex, explanation: question.comment ?? '',
  };
});
if (rows.length !== practiceQuestionCount) {
  throw new Error(`Esperadas ${practiceQuestionCount} questões revisadas. Encontradas ${rows.length}.`);
}

// Dollar quoting preserves quotes, backslashes and line breaks in the source text.
const json = JSON.stringify(rows);
let delimiter = '$practice$';
while (json.includes(delimiter)) delimiter = delimiter.replace(/\$$/, '_$');
const sql = `begin;
insert into practice_private.questions as q
  (id, category, title, href, format, prompt, options, correct_index, explanation)
select id, category, title, href, format, prompt, options, correct_index, explanation
from jsonb_to_recordset(${delimiter}${json}${delimiter}::jsonb) as bank(
  id text, category text, title text, href text, format text, prompt text,
  options jsonb, correct_index integer, explanation text
)
on conflict (id) do update set category = excluded.category, title = excluded.title, href = excluded.href,
  format = excluded.format, prompt = excluded.prompt, options = excluded.options,
  correct_index = excluded.correct_index, explanation = excluded.explanation;
do $$ begin
  if (select count(*) from practice_private.questions) <> ${practiceQuestionCount} then
    raise exception 'unexpected_practice_bank_size';
  end if;
end $$;
commit;
`;
writeFileSync(destination, sql, 'utf8');
console.log(`${rows.length} questões exportadas.`);
