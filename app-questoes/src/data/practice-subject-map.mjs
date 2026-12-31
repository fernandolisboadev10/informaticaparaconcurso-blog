const exactModules = new Map([
  ['Sistemas', 'sistemas-operacionais'], ['Hardware', 'hardware'],
  ['Office', 'office-aplicativos'], ['Arquivos', 'arquivos'],
  ['Redes', 'redes'], ['Segurança', 'seguranca-informacao'],
  ['Word', 'word-writer'], ['Edição de documentos', 'word-writer'],
  ['Excel', 'excel-calc'], ['PowerPoint', 'powerpoint-impress'],
  ['Outlook', 'correio-eletronico'], ['Access', 'banco-dados-access'],
  ['Sistemas operacionais', 'sistemas-operacionais'],
  ['Office e LibreOffice', 'office-aplicativos'],
  ['Navegação, busca e redes sociais', 'internet-navegacao'],
  ['Redes de computadores', 'redes'], ['Redes e Internet', 'redes'],
  ['Computação em nuvem', 'computacao-nuvem'],
  ['CID, malware e proteção', 'seguranca-informacao'],
  ['Criptografia e certificação', 'seguranca-informacao'],
  ['Evidência digital e cadeia de custódia', 'seguranca-informacao'],
  ['Segurança da informação', 'seguranca-informacao'],
  ['Inteligência artificial', 'inteligencia-artificial'],
  ['Inteligência artificial, Big Data e ciência de dados', 'inteligencia-artificial'],
  ['Criptomoedas', 'criptomoedas-blockchain'],
  ['Organização de arquivos', 'arquivos'],
]);

const sourceSubjects = new Map([
  ['/aplicativos-para-seguranca-antivirus-firewall-antispyware/', 'seguranca-informacao'],
  ['/aula-hardware-memorias-ram-rom-cache/', 'hardware'],
  ['/backup-seguranca-da-informacao/', 'seguranca-informacao'],
  ['/buscador-e-navegador/', 'internet-navegacao'],
  ['/cebraspe-como-funciona-a-banca-e-o-que-ela-cobra-em-informatica/', 'informatica-concursos'],
  ['/cloud-storage-armazenamento-de-dados-na-nuvem/', 'computacao-nuvem'],
  ['/comandos-basicos-do-linux/', 'sistemas-operacionais'],
  ['/como-estudar-informatica-para-concurso/', 'informatica-concursos'],
  ['/como-estudar-para-concurso/', 'informatica-concursos'],
  ['/compactacao-de-arquivos-zip-rar-7z-concursos/', 'arquivos'],
  ['/concurso-policia-civil-cebraspe-informatica/', 'informatica-concursos'],
  ['/concurso-trt-8-2026/', 'informatica-concursos'],
  ['/excel-em-concursos-publicos/', 'excel-calc'],
  ['/fonte-de-alimentacao-nobreak-estabilizador-concursos/', 'hardware'],
  ['/formulas-do-excel/', 'excel-calc'],
  ['/hardware-para-concursos/', 'hardware'],
  ['/hd-ssd-nvme-armazenamento-concursos/', 'hardware'],
  ['/informatica-cebraspe-pm-ma-2026/', 'informatica-concursos'],
  ['/informatica-concursos-gerenciamento-arquivos-pastas/', 'arquivos'],
  ['/informatica-para-concursos-5-duvidas-prova/', 'informatica-concursos'],
  ['/libreoffice-para-concursos/', 'office-aplicativos'],
  ['/linux-para-concursos/', 'sistemas-operacionais'],
  ['/lixeira-do-windows-para-concursos/', 'arquivos'],
  ['/malwares-e-ameacas-seguranca-da-informacao/', 'seguranca-informacao'],
  ['/microsoft-word-para-concursos/', 'word-writer'],
  ['/nocoes-de-informatica/', 'informatica-concursos'],
  ['/o-que-e-extranet/', 'redes'], ['/operadores-de-busca/', 'internet-navegacao'],
  ['/perifericos-entrada-saida-concurso/', 'hardware'],
  ['/permissoes-linux-chmod-concursos/', 'sistemas-operacionais'],
  ['/powerpoint-o-que-cai-nos-concursos/', 'powerpoint-impress'],
  ['/redes-de-computadores-para-concursos/', 'redes'],
  ['/regra-3-2-1/', 'seguranca-informacao'], ['/saas-paas-iaas/', 'computacao-nuvem'],
  ['/simulado-arquivos/', 'arquivos'], ['/simulado-hardware/', 'hardware'],
  ['/simulado-office/', 'office-aplicativos'], ['/simulado-redes/', 'redes'],
  ['/simulado-seguranca-da-informacao/', 'seguranca-informacao'],
  ['/simulado-sistemas/', 'sistemas-operacionais'],
  ['/sistema-windows-7-10-11-para-concursos/', 'sistemas-operacionais'],
  ['/sistemas-de-arquivos/', 'arquivos'], ['/tipos-de-arquivo/', 'arquivos'],
  ['/tipos-redes-computadores-concursos/', 'redes'], ['/topologias-de-rede-concursos/', 'redes'],
  ['/windows-10-para-concursos/', 'sistemas-operacionais'],
  ['/windows-vs-linux-para-concursos/', 'sistemas-operacionais'],
]);

export function subjectForPracticeEntry(entry) {
  const module = entry.question.module;
  if (module === 'Internet, intranet e e-mail') {
    return /e-?mail|correio|outlook|smtp|imap|pop3/i.test(entry.question.text)
      ? 'correio-eletronico' : 'internet-navegacao';
  }
  if (module && exactModules.has(module)) return exactModules.get(module);
  return sourceSubjects.get(entry.href) ?? null;
}

export function subjectsForPracticeEntry(entry) {
  const subject = subjectForPracticeEntry(entry);
  if (subject !== 'sistemas-operacionais') return subject ? [subject] : [];

  // Classify the prompt, not distractors or explanations mentioning the other OS.
  const text = entry.question.text;
  const windows = /\bwindows\b|explorador de arquivos|gerenciador de tarefas|powershell/i.test(text);
  const linux = /\blinux\b|ubuntu|debian|fedora|\b(?:sudo|chmod|chown|bash|apt|grep)\b/i.test(text);
  if (windows || linux) return [...(windows ? ['windows'] : []), ...(linux ? ['linux'] : [])];
  if (/linux/.test(entry.href) && !/windows/.test(entry.href)) return ['linux'];
  if (/windows/.test(entry.href) && !/linux/.test(entry.href)) return ['windows'];
  // General OS concepts and comparisons can be studied under either filter.
  return ['windows', 'linux'];
}
