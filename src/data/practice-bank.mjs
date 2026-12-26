export const practiceQuestionCount = 882;

const technicalCategories = new Set(['Sistemas', 'Hardware', 'Office', 'Arquivos', 'Redes', 'Segurança']);
const technicalQuizzes = new Set([
  'concurso-policia-civil-cebraspe-informatica',
  'concurso-trt-8-2026',
  'informatica-cebraspe-pm-ma-2026',
  'informatica-para-concursos-5-duvidas-prova',
  'nocoes-de-informatica',
  'simulado-cebraspe-informatica',
  'simulado-vespera-concurso',
]);

/**
 * @typedef {{type: 'ce' | 'mc', text: string, options?: string[], answer: string, comment?: string, informatics?: boolean, module?: string}} RawQuestion
 * @typedef {{id: string, title: string, href: string, category: string, question: RawQuestion}} PracticeEntry
 * @param {Record<string, {questions: RawQuestion[]}>} quizzes
 * @param {{id: string, data: {title: string, category: string}}[]} posts
 * @returns {PracticeEntry[]}
 */
export function collectPracticeQuestions(quizzes, posts) {
  const bySlug = new Map(posts.map(post => [post.id, post.data]));
  const entries = [];
  for (const [slug, quiz] of Object.entries(quizzes)) {
    const post = bySlug.get(slug);
    if (!post) continue;
    const technical = technicalCategories.has(post.category) || technicalQuizzes.has(slug);
    for (const [index, question] of quiz.questions.entries()) {
      if (question.informatics ?? technical) {
        entries.push({ id: `${slug}:${index + 1}`, title: post.title, href: `/${slug}/`, category: post.category, question });
      }
    }
  }
  entries.push(...practiceAdditions);
  return entries;
}

export const practiceAdditions = [
  {
    id: 'revisao-ia-big-data-ciencia-dados:1',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'Big Data refere-se ao conjunto de técnicas e tecnologias que permitem o processamento de grandes volumes de dados, que não podem ser tratados com métodos tradicionais.', answer: 'C', comment: 'Big Data lida com conjuntos de dados muito volumosos e complexos, que não são manejáveis por métodos comuns de processamento.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:2',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'A inteligência artificial utiliza algoritmos que aprendem com dados, mas não necessita de grandes volumes de dados para realizar tarefas básicas.', answer: 'C', comment: 'Sistemas de IA podem funcionar com conjuntos pequenos em tarefas simples. Aplicações avançadas frequentemente exigem mais dados para aprender e generalizar.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:3',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'Em ciência de dados, o processo inclui coleta, limpeza, análise e visualização dos dados para apoiar a tomada de decisão.', answer: 'C', comment: 'O ciclo de ciência de dados inclui coleta, preparação, análise e visualização para gerar informações úteis à tomada de decisão.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:4',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'Algoritmos de aprendizado supervisionado em IA dependem de dados rotulados para treinar modelos que possam fazer previsões sobre novos dados.', answer: 'C', comment: 'No aprendizado supervisionado, o modelo aprende a partir de exemplos rotulados para prever resultados em dados ainda não vistos.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:5',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'Big Data sempre envolve dados estruturados, pois dados não estruturados são incompatíveis com análise em larga escala.', answer: 'E', comment: 'Big Data inclui dados estruturados e não estruturados, como textos, imagens e vídeos.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:6',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'Na inteligência artificial, o aprendizado por reforço consiste em criar agentes que aprendem a tomar decisões por meio de recompensas e punições.', answer: 'C', comment: 'No aprendizado por reforço, um agente interage com o ambiente e ajusta suas ações com base em recompensas e penalidades.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:7',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'Na ciência de dados, a etapa de modelagem é exclusivamente a criação de modelos estatísticos tradicionais, sem aplicação de algoritmos de machine learning.', answer: 'E', comment: 'A modelagem em ciência de dados também pode usar algoritmos de aprendizado de máquina para identificar padrões e produzir previsões.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:8',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'A análise preditiva baseada em ciência de dados permite antecipar tendências futuras com base em dados históricos.', answer: 'C', comment: 'A análise preditiva usa dados históricos para estimar tendências e resultados futuros.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:9',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'O uso de Big Data não necessita de ferramentas específicas para armazenamento e processamento, podendo ser realizado em qualquer sistema de gerenciamento de banco de dados comum.', answer: 'E', comment: 'Volume, variedade e velocidade dos dados de Big Data podem exigir ferramentas especializadas de armazenamento e processamento.' },
  },
  {
    id: 'revisao-ia-big-data-ciencia-dados:10',
    title: 'Revisão: Inteligência artificial, Big Data e ciência de dados',
    href: '/simulado-cebraspe-informatica/', category: 'Sistemas',
    question: { type: 'ce', module: 'Inteligência artificial, Big Data e ciência de dados', text: 'No contexto de inteligência artificial, os dados de treinamento devem ser representativos para evitar vieses e garantir a generalização do modelo.', answer: 'C', comment: 'Dados de treinamento representativos ajudam a reduzir vieses e a melhorar a generalização do modelo para casos novos. Eles não garantem, por si só, que todos os vieses sejam eliminados.' },
  },
];
