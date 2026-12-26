import { writeFileSync } from 'node:fs';
import { practiceAdditions, practiceQuestionCount } from '../src/data/practice-bank.mjs';

const destination = process.argv[2];
if (!destination) throw new Error('Uso: node scripts/export-practice-additions.mjs <arquivo-sql>');
const rows = practiceAdditions.map(({ id, title, href, category, question }) => {
  const options = question.type === 'ce' ? ['Certo', 'Errado'] : question.options;
  const correctIndex = (question.type === 'ce' ? ['C', 'E'] : ['A', 'B', 'C', 'D', 'E', 'F']).indexOf(question.answer);
  if (!options?.[correctIndex] || !question.text.trim()) throw new Error(`Questão inválida: ${id}`);
  return {
    id, category, title, href, format: question.type, prompt: question.text, options,
    correct_index: correctIndex, explanation: question.comment ?? '',
  };
});
if (rows.length !== 10 || new Set(rows.map(row => row.id)).size !== rows.length) {
  throw new Error('O bloco de novas questões precisa conter 10 IDs únicos.');
}

const json = JSON.stringify(rows);
let delimiter = '$newpractice$';
while (json.includes(delimiter)) delimiter = delimiter.replace(/\$$/, '_$');
writeFileSync(destination, `begin;
insert into practice_private.questions as q
  (id, category, title, href, format, prompt, options, correct_index, explanation)
select id, category, title, href, format, prompt, options, correct_index, explanation
from jsonb_to_recordset(${delimiter}${json}${delimiter}::jsonb) as bank(
  id text, category text, title text, href text, format text, prompt text,
  options jsonb, correct_index integer, explanation text
)
on conflict (id) do nothing;
do $$ begin
  if (select count(*) from practice_private.questions) <> ${practiceQuestionCount} then
    raise exception 'unexpected_practice_bank_size';
  end if;
end $$;
commit;
`, 'utf8');
console.log(`${rows.length} questões novas exportadas sem atualizar as existentes.`);
