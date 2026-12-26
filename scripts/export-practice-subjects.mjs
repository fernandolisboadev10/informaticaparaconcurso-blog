import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { collectPracticeQuestions, practiceQuestionCount } from '../src/data/practice-bank.mjs';
import { subjectForPracticeEntry } from '../src/data/practice-subject-map.mjs';

const destination = process.argv[2];
if (!destination) throw new Error('Uso: node scripts/export-practice-subjects.mjs <arquivo-sql>');
const quizzes = Object.fromEntries(readdirSync('src/data/quizzes').filter(file => file.endsWith('.json')).sort().map(file =>
  [file.slice(0, -5), JSON.parse(readFileSync(`src/data/quizzes/${file}`, 'utf8'))]));
const posts = [];
for (const file of readdirSync('src/content/blog').filter(file => file.endsWith('.md'))) {
  const { frontmatter } = await parseFrontmatter(readFileSync(`src/content/blog/${file}`, 'utf8'));
  if (!frontmatter.draft && new Date(frontmatter.date).getTime() <= Date.now()) {
    posts.push({ id: file.slice(0, -3), data: frontmatter });
  }
}
const entries = collectPracticeQuestions(quizzes, posts);
if (entries.length !== practiceQuestionCount) throw new Error(`Banco alterado: ${entries.length} questões.`);
const rows = entries.map(entry => ({ id: entry.id, subject: subjectForPracticeEntry(entry) }));
const missing = rows.filter(row => !row.subject);
if (missing.length) throw new Error(`Questões sem assunto: ${missing.map(row => row.id).join(', ')}`);
const counts = Object.groupBy(rows, row => row.subject);
const menuKeys = [...readFileSync('src/data/practice-subjects.ts', 'utf8').matchAll(/key:\s*'([^']+)'/g)].map(match => match[1]);
const emptyMenuKeys = menuKeys.filter(key => !counts[key]?.length);
if (emptyMenuKeys.length) throw new Error(`Assuntos do menu sem questões: ${emptyMenuKeys.join(', ')}`);
console.log('Correspondência validada para', rows.length, 'questões.');
for (const [subject, items] of Object.entries(counts).sort()) console.log(`${subject}: ${items.length}`);

const json = JSON.stringify(rows);
let delimiter = '$subjects$';
while (json.includes(delimiter)) delimiter = delimiter.replace(/\$$/, '_$');
writeFileSync(destination, `begin;
create table if not exists practice_private.question_subjects (
  question_id text primary key references practice_private.questions(id) on delete cascade,
  subject text not null check (subject in (
    'informatica-concursos','arquivos','hardware','sistemas-operacionais','internet-navegacao',
    'redes','correio-eletronico','computacao-nuvem','word-writer','excel-calc',
    'powerpoint-impress','banco-dados-access','office-aplicativos','seguranca-informacao',
    'inteligencia-artificial','criptomoedas-blockchain'
  ))
);
delete from practice_private.question_subjects;
insert into practice_private.question_subjects(question_id, subject)
select id, subject from jsonb_to_recordset(${delimiter}${json}${delimiter}::jsonb) as mapped(id text, subject text);

create or replace function practice_private.practice_start(p_email text, p_category text, p_format text, p_size integer, p_review boolean)
returns jsonb language plpgsql stable set search_path = ''
as $$
begin
  if not practice_private.has_access(p_email) then
    raise exception 'practice_access_required' using errcode = '42501';
  end if;
  if p_size is null or p_size not in (5, 10, 20)
    or (p_format is not null and p_format not in ('ce', 'mc'))
    or (p_category is not null and not exists (
      select 1 from practice_private.question_subjects where subject = p_category
    )) then
    raise exception 'invalid_practice_filters' using errcode = '22023';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', picked.id, 'prompt', picked.prompt, 'options', picked.options,
      'category', coalesce(p_category, picked.category), 'format', picked.format,
      'title', picked.title, 'href', picked.href
    ) order by picked.position), '[]'::jsonb)
    from (
      select q.*, random() as position
      from practice_private.questions q
      left join practice_private.progress p on p.question_id = q.id and p.email = p_email
      where (p_category is null or exists (
          select 1 from practice_private.question_subjects m
          where m.question_id = q.id and m.subject = p_category
        ))
        and (p_format is null or q.format = p_format)
        and (p_review is not true or p.last_correct is false)
      order by position
      limit p_size
    ) picked
  );
end;
$$;
revoke all on function practice_private.practice_start(text, text, text, integer, boolean) from public;
commit;
`, 'utf8');
