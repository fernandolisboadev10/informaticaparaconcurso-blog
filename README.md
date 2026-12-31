# informaticaparaconcurso.com.br

Blog Informática para Concurso, feito em Astro e publicado na Vercel. Migrado do WordPress.

```bash
npm install
npm run dev      # servidor local
npm run build    # gera dist/
npm run migrate  # baixa posts, páginas e mídia do WordPress (informaticaparaconcurso.com.br)
```

O arquivo `public/CNAME` aponta para `informaticaparaconcurso.com.br`.

## Gerador de questões e app separado

O menu e as chamadas de estudo apontam para [Gerador de questões](https://www.geradordequestoes.site/). As antigas rotas `/questoes/`, `/questoes/treinar/` e `/questoes/aluno/` redirecionam temporariamente para esse endereço. Os exercícios dos artigos continuam no site.

O banco, login, checkout da Hotmart, APIs, scripts e migrações foram separados em [`app-questoes`](app-questoes/README.md), com configuração própria para desenvolvimento e publicação futura. A pasta preserva o acervo local e não contém credenciais. Contas, progresso e compras permanecem nos serviços existentes.

## Mover a pasta do projeto

Mova a pasta inteira, incluindo o `.git` oculto e o `.env` local. Abra o novo local como projeto no Codex ou no editor. O hook local de `pre-commit` usa `scripts/stamp-updated.mjs` dentro do projeto.

Se houver cópias de trabalho vinculadas listadas em `git worktree list`, rode `git worktree repair` na nova raiz para reconectá-las. Em seguida, confira `git status --short --branch` na raiz e em cada cópia em uso.
