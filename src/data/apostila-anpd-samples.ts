// Public sample only: three original items, without exposing the complete paid PDF.
export const anpdSamples = [
  {
    id: 'seguranca', name: 'Segurança da informação', short: 'Segurança', page: 18,
    source: 'Questão autoral · Capítulo 1', question: 2,
    text: 'O uso de OAuth 2.0, sem extensão adicional, define necessariamente como o usuário final será autenticado perante a aplicação cliente.',
    answer: 'E',
    comment: 'OAuth 2.0 é um framework de autorização delegada. Para identidade e autenticação sobre OAuth, usa-se OIDC.',
  },
  {
    id: 'dados', name: 'Bancos de dados', short: 'Dados', page: 73,
    source: 'Questão autoral · Capítulo 5', question: 4,
    text: 'Uma LEFT JOIN pode preservar linhas da relação à esquerda mesmo quando não há correspondência na relação à direita.',
    answer: 'C',
    comment: 'A operação de junção preserva linhas da esquerda, com NULL à direita na ausência de correspondência. Filtros posteriores em WHERE podem eliminar linhas.',
  },
  {
    id: 'governanca', name: 'Governança e ITIL 4', short: 'ITIL 4', page: 147,
    source: 'Questão autoral · Capítulo 10', question: 4,
    text: 'Na cadeia de valor de serviço, as atividades devem ocorrer sempre em sequência linear fixa.',
    answer: 'E',
    comment: 'Atividades da cadeia podem ser combinadas em fluxos conforme a demanda e o resultado esperado.',
  },
] as const;
