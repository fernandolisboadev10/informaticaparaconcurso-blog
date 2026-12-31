type Dashboard = { signedIn: boolean; email?: string; emailEnabled: boolean; checkoutAvailable: boolean } & (
  { hasAccess: false } | { hasAccess: true; answered: number; correct: number; total: number }
);
type Question = {
  id: string;
  prompt: string;
  options: string[];
  category: string;
  title: string;
  href: string;
};
import { practiceSubjects } from '../data/practice-subjects';
import { trackPractice } from './practice-analytics';
type Correction = { correct: boolean; correctIndex: number; explanation: string };

async function request<T>(action: string, fields: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch('/api/practice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...fields }),
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error('practice_api'), { code: result.error });
  return result as T;
}

export function initPractice(root: HTMLElement) {
  const find = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const status = find('status');
  const login = find('login');
  const pending = find('pending');
  const workspace = find('workspace');
  const redeem = find('redeem');
  const redeemForm = find<HTMLFormElement>('redeem-form');
  const loginForm = find<HTMLFormElement>('login-form');
  const registerForm = find<HTMLFormElement>('register-form');
  const registerToggle = find<HTMLButtonElement>('register-toggle');
  const linkForm = find<HTMLFormElement>('link-form');
  const linkToggle = find<HTMLButtonElement>('link-toggle');
  const logout = find<HTMLButtonElement>('logout');
  const refresh = find<HTMLButtonElement>('check-access');
  const checkout = find<HTMLButtonElement>('checkout');
  const filters = find<HTMLFormElement>('filters');
  const subject = filters.querySelector<HTMLSelectElement>('[name="category"]')!;
  const format = filters.querySelector<HTMLSelectElement>('[name="format"]')!;
  const review = filters.querySelector<HTMLInputElement>('[name="review"]')!;
  const reviewErrors = find<HTMLButtonElement>('review-errors');
  const questionPanel = find('question');
  const prompt = find('prompt');
  const options = find('options');
  const answerForm = find<HTMLFormElement>('answer-form');
  const feedback = find('feedback');
  const submit = find<HTMLButtonElement>('submit');
  const next = find<HTMLButtonElement>('next');
  const finished = find('finished');
  const controls = [find<HTMLButtonElement>('start'), submit, next, refresh, checkout, reviewErrors];

  let signedIn = false;
  let sessionVersion = 0;
  let busy = false;
  let block: Question[] = [];
  let position = 0;
  let answered = 0;
  let correct = 0;
  const token = new URLSearchParams(location.hash.slice(1)).get('acesso');
  if (token) history.replaceState(null, '', location.pathname + location.search);

  function drawScore() {
    find('round-score').hidden = !block.length;
    const percentage = answered ? Math.round(correct / answered * 100) : 0;
    const errors = answered - correct;
    const pendingAnswers = Math.max(0, block.length - answered);
    find('accuracy').textContent = answered ? `${percentage}%` : '—';
    find('score-ring').setAttribute('aria-valuenow', String(percentage));
    find('score-ring').style.setProperty('--score-progress', `${percentage}%`);
    find('score-message').textContent = !answered
      ? 'Responda às questões para ver sua taxa de acerto.'
      : percentage >= 80
        ? 'Ótimo ritmo. Continue assim!'
        : percentage >= 50
          ? 'Bom caminho. Revise os pontos que errou.'
          : 'Cada resposta é uma chance de aprender.';
    find('correct-count').textContent = String(correct);
    find('error-count').textContent = String(errors);
    find('pending-count').textContent = String(pendingAnswers);
    find('correct-bar').style.width = block.length ? `${100 * correct / block.length}%` : '0%';
    find('error-bar').style.width = block.length ? `${100 * errors / block.length}%` : '0%';
    find('pending-bar').style.width = block.length ? `${100 * pendingAnswers / block.length}%` : '0%';
  }

  function clearRound() {
    block = [];
    position = answered = correct = 0;
    questionPanel.hidden = finished.hidden = true;
    options.replaceChildren();
    prompt.textContent = '';
    find('explanation').textContent = '';
    drawScore();
  }

  async function loadDashboard(version: number) {
    const dashboard = await request<Dashboard>('dashboard');
    if (version !== sessionVersion) return;
    signedIn = dashboard.signedIn;
    login.hidden = signedIn;
    logout.hidden = !signedIn;
    linkToggle.hidden = !dashboard.emailEnabled;
    if (!dashboard.emailEnabled) linkForm.hidden = true;
    checkout.hidden = !dashboard.checkoutAvailable;
    find('account-email').textContent = dashboard.email ?? '';
    pending.hidden = !signedIn || dashboard.hasAccess;
    workspace.hidden = !dashboard.hasAccess;
    if (!dashboard.hasAccess) {
      clearRound();
      return;
    }
    const errors = dashboard.answered - dashboard.correct;
    reviewErrors.hidden = errors === 0;
    find('student-message').textContent = dashboard.answered
      ? 'Seu progresso está salvo. Monte outro bloco ou volte às questões que errou.'
      : 'Escolha um assunto e comece seu primeiro treino.';
    const completion = dashboard.total ? Math.round(dashboard.answered / dashboard.total * 100) : 0;
    find('history-answered').textContent = String(dashboard.answered);
    find('history-correct').textContent = String(dashboard.correct);
    find('history-errors').textContent = String(errors);
    find('bank-progress').style.width = `${completion}%`;
    const progressTrack = find('bank-progress-track');
    progressTrack.setAttribute('aria-valuenow', String(completion));
    find('bank-progress-caption').textContent = `${completion}% do banco respondido`;
  }

  async function checkSession() {
    const version = sessionVersion;
    status.textContent = 'Consultando seu acesso…';
    try {
      await loadDashboard(version);
      if (version === sessionVersion) status.textContent = '';
    } catch {
      if (version !== sessionVersion) return;
      status.textContent = 'Não foi possível consultar seu acesso agora. Atualize a página para tentar de novo.';
    }
  }

  async function run(task: (version: number) => Promise<void>) {
    if (busy || !signedIn) return;
    const version = sessionVersion;
    busy = true;
    controls.forEach(button => { button.disabled = true; });
    try {
      await task(version);
    } catch (error) {
      if (version !== sessionVersion) return;
      if ((error as { code?: string }).code === 'access') {
        clearRound();
        workspace.hidden = true;
        pending.hidden = false;
        status.textContent = 'Sua conta está sem acesso ao banco.';
      } else {
        status.textContent = 'Não foi possível concluir a ação. Tente novamente.';
      }
    } finally {
      busy = false;
      controls.forEach(button => { button.disabled = false; });
    }
  }

  function showQuestion() {
    const question = block[position];
    questionPanel.hidden = false;
    feedback.hidden = next.hidden = true;
    submit.hidden = false;
    find('number').textContent = `Questão ${position + 1} de ${block.length}`;
    find('category').textContent = practiceSubjects.find(subject => subject.key === question.category)?.name ?? question.category;
    prompt.textContent = question.prompt;
    options.replaceChildren(...question.options.map((text, index) => {
      const label = document.createElement('label');
      label.className = 'practice-option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'choice';
      input.value = String(index);
      input.required = true;
      const option = document.createElement('span');
      option.textContent = text;
      label.append(input, option);
      return label;
    }));
    prompt.focus();
  }

  redeem.hidden = !token;
  if (!token && new URLSearchParams(location.search).has('compra')) {
    registerForm.hidden = false;
    registerToggle.setAttribute('aria-expanded', 'true');
  }
  if (!token) void checkSession();
  redeemForm.addEventListener('submit', async event => {
    event.preventDefault();
    const values = new FormData(redeemForm);
    const password = values.get('password');
    if (password !== values.get('confirmation')) {
      status.textContent = 'As duas senhas precisam ser iguais.';
      return;
    }
    const redeemButton = redeemForm.querySelector('button')!;
    redeemButton.disabled = true;
    try {
      await request('redeem', { token, password });
      redeemForm.reset();
      redeem.hidden = true;
      await checkSession();
    } catch (error) {
      if ((error as { code?: string }).code === 'expired_link') {
        redeem.hidden = true;
        login.hidden = false;
        if (!linkToggle.hidden) linkToggle.click();
        status.textContent = 'Este link expirou ou já foi usado. Peça outro para criar sua senha.';
      } else {
        status.textContent = 'Não foi possível abrir o treino. Tente novamente.';
      }
    } finally {
      redeemButton.disabled = false;
    }
  });
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = loginForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const values = new FormData(loginForm);
    button.disabled = true;
    status.textContent = 'Entrando…';
    try {
      await request('login', { email: values.get('email'), password: values.get('password') });
      loginForm.reset();
      await checkSession();
    } catch (error) {
      status.textContent = (error as { code?: string }).code === 'credentials'
        ? 'Não foi possível entrar. Confira o e-mail e a senha da sua conta.'
        : 'O serviço de login está indisponível. Tente novamente em instantes.';
    } finally {
      button.disabled = false;
    }
  });
  registerToggle.addEventListener('click', () => {
    registerForm.hidden = !registerForm.hidden;
    registerToggle.setAttribute('aria-expanded', String(!registerForm.hidden));
    if (!registerForm.hidden) registerForm.querySelector('input')?.focus();
  });
  registerForm.addEventListener('focusin', () => trackPractice('practice_register_start'), { once: true });
  registerForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = registerForm.querySelector('button')!;
    const values = new FormData(registerForm);
    const password = values.get('password');
    if (password !== values.get('confirmation')) {
      status.textContent = 'As duas senhas precisam ser iguais.';
      return;
    }
    button.disabled = true;
    try {
      await request('register', { email: values.get('email'), password });
      trackPractice('practice_register_complete');
      registerForm.reset();
      await checkSession();
    } catch (error) {
      status.textContent = (error as { code?: string }).code === 'account_exists'
        ? 'Já existe uma conta com este e-mail. Use o formulário de login.'
        : 'Não foi possível criar sua conta. Confira os campos e tente de novo.';
    } finally {
      button.disabled = false;
    }
  });
  linkToggle.addEventListener('click', () => {
    linkForm.hidden = !linkForm.hidden;
    linkToggle.setAttribute('aria-expanded', String(!linkForm.hidden));
    if (!linkForm.hidden) {
      const input = linkForm.querySelector('input')!;
      const email = loginForm.querySelector<HTMLInputElement>('input[name="email"]')!;
      input.value ||= email.value;
      input.focus();
    }
  });
  linkForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = linkForm.querySelector('button')!;
    button.disabled = true;
    status.textContent = 'Solicitando seu link…';
    try {
      await request('request-link', { email: new FormData(linkForm).get('email') });
      status.textContent = 'Se a compra estiver confirmada, enviaremos o link para criar ou recuperar sua senha.';
    } catch {
      status.textContent = 'Não foi possível solicitar o link agora. Tente novamente em instantes.';
    } finally {
      button.disabled = false;
    }
  });
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      await request('logout');
      sessionVersion++;
      signedIn = false;
      clearRound();
      workspace.hidden = pending.hidden = logout.hidden = true;
      login.hidden = false;
      status.textContent = '';
    } catch {
      status.textContent = 'Não foi possível sair. Tente novamente.';
    } finally {
      logout.disabled = false;
    }
  });
  refresh.addEventListener('click', () => void run(async version => {
    status.textContent = 'Consultando seu acesso…';
    await loadDashboard(version);
    if (version === sessionVersion) status.textContent = pending.hidden ? '' : 'A compra ainda não foi localizada.';
  }));
  checkout.addEventListener('click', () => void run(async version => {
    status.textContent = 'Abrindo o checkout da Hotmart…';
    const { url } = await request<{ url: string }>('checkout');
    if (version !== sessionVersion) return;
    trackPractice('practice_hotmart_checkout_open');
    location.assign(url);
  }));
  find('new-training').addEventListener('click', () => {
    review.checked = false;
    subject.focus();
  });
  reviewErrors.addEventListener('click', () => {
    subject.value = '';
    format.value = '';
    review.checked = true;
    filters.requestSubmit();
  });
  find('generator').addEventListener('click', () => trackPractice('practice_generator_click', { placement: 'student_area' }));
  filters.addEventListener('submit', event => {
    event.preventDefault();
    void run(async version => {
      status.textContent = 'Preparando seu treino…';
      const values = new FormData(filters);
      const questions = await request<Question[]>('start', {
        category: values.get('category') || null,
        format: values.get('format') || null,
        size: Number(values.get('size')),
        review: values.has('review'),
      });
      if (version !== sessionVersion) return;
      clearRound();
      block = questions;
      drawScore();
      status.textContent = block.length ? '' : 'Não há questões para esta seleção. Altere os filtros e tente novamente.';
      if (block.length) showQuestion();
    });
  });
  answerForm.addEventListener('submit', event => {
    event.preventDefault();
    const choice = new FormData(answerForm).get('choice');
    const question = block[position];
    if (!question || typeof choice !== 'string' || submit.hidden) return;

    void run(async version => {
      const result = await request<Correction>('answer', { questionId: question.id, choice: Number(choice) });
      if (version !== sessionVersion) return;
      answered++;
      if (result.correct) correct++;
      options.querySelectorAll('input').forEach(input => {
        input.disabled = true;
        input.parentElement?.classList.toggle('is-correct', Number(input.value) === result.correctIndex);
        input.parentElement?.classList.toggle('is-wrong', input.checked && !result.correct);
      });
      find('verdict').textContent = result.correct ? 'Você acertou.' : `Gabarito: ${question.options[result.correctIndex]}`;
      find('explanation').textContent = result.explanation;
      const lesson = find<HTMLAnchorElement>('lesson');
      lesson.href = new URL(question.href, "https://informaticaparaconcurso.com.br").href;
      lesson.textContent = `Revisar a aula: ${question.title} ↗`;
      feedback.hidden = false;
      submit.hidden = true;
      next.hidden = false;
      next.textContent = answered === block.length ? 'Ver resultado →' : 'Próxima questão →';
      drawScore();
      feedback.focus();
      status.textContent = '';
      await loadDashboard(version);
    });
  });
  next.addEventListener('click', () => {
    if (position + 1 < block.length) {
      position++;
      showQuestion();
      return;
    }
    questionPanel.hidden = true;
    finished.hidden = false;
    find('summary').textContent = `Você acertou ${correct} de ${block.length} questões nesta rodada.`;
    finished.querySelector('h2')?.focus();
  });
  find('reset').addEventListener('click', () => {
    clearRound();
    filters.querySelector('select')?.focus();
  });
}
