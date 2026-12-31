import type { Session, SupabaseClient } from '@supabase/supabase-js';

interface Dashboard {
  hasAccess: boolean;
  total: number;
  answered: number;
  correct: number;
  errors: number;
}

interface Question {
  id: string;
  prompt: string;
  source: string;
  options: string[];
}

interface Correction {
  correct: boolean;
  correctIndex: number;
  explanation: string;
}

export function initStudentArea(root: HTMLElement, client: SupabaseClient) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const status = get('[data-status]');
  const login = get('[data-login]');
  const loginForm = get<HTMLFormElement>('[data-login-form]');
  const logout = get<HTMLButtonElement>('[data-logout]');
  const checkAccess = get<HTMLButtonElement>('[data-check-access]');
  const workspace = get('[data-workspace]');
  const module = get<HTMLSelectElement>('#student-module');
  const form = get<HTMLFormElement>('[data-question]');
  const prompt = get('[data-prompt]');
  const choices = get('[data-choices]');
  const submit = get<HTMLButtonElement>('[data-submit]');
  const feedback = get('[data-feedback]');
  const next = get<HTMLButtonElement>('[data-next]');
  const controls = [get<HTMLButtonElement>('[data-train]'), get<HTMLButtonElement>('[data-review]'), submit, next];
  let userId: string | null | undefined;
  let question: Question | null = null;
  let practice = { module: null as string | null, review: false };
  let busy = false;
  let authVersion = 0;

  async function loadDashboard(version = authVersion) {
    const response = await client.rpc('student_dashboard');
    if (version !== authVersion) return;
    if (response.error) throw response.error;
    const dashboard = response.data as Dashboard;
    workspace.hidden = !dashboard.hasAccess;
    checkAccess.hidden = dashboard.hasAccess;
    if (!dashboard.hasAccess) {
      status.textContent = 'Esta conta ainda não tem acesso ao banco de questões. Se o pagamento já foi confirmado, atualize o acesso.';
      return;
    }
    get('[data-answered]').textContent = String(dashboard.answered);
    get('[data-correct]').textContent = String(dashboard.correct);
    get('[data-errors]').textContent = String(dashboard.errors);
    get('[data-total]').textContent = `${dashboard.total} questões disponíveis`;
  }

  async function showSession(session: Session | null) {
    const id = session?.user.id ?? null;
    if (id === userId) return;
    userId = id;
    const version = ++authVersion;
    question = null;
    form.hidden = true;
    workspace.hidden = true;
    checkAccess.hidden = true;
    login.hidden = !!session;
    logout.hidden = !session;
    status.textContent = session ? 'Carregando seu progresso…' : '';
    if (!session) return;
    try {
      await loadDashboard(version);
      if (version === authVersion && !workspace.hidden) status.textContent = '';
    } catch {
      if (version === authVersion) status.textContent = 'Não foi possível carregar seu acesso. Atualize a página para tentar novamente.';
    }
  }

  status.textContent = 'Verificando sua sessão…';
  client.auth.onAuthStateChange((_event, session) => {
    // Run database RPCs outside the auth callback so they can acquire the session lock.
    setTimeout(() => void showSession(session), 0);
  });

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector('button')!;
    const email = String(new FormData(loginForm).get('email') ?? '').trim();
    button.disabled = true;
    status.textContent = 'Solicitando link de acesso…';
    try {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: root.dataset.registration === 'true',
          emailRedirectTo: new URL('/questoes/aluno/', location.origin).href,
        },
      });
      status.textContent = error?.status === 429
        ? 'Aguarde alguns minutos antes de pedir outro link.'
        : 'Se este e-mail estiver cadastrado, o link chegará na sua caixa de entrada.';
    } catch {
      status.textContent = 'O serviço de login está indisponível. Tente novamente em instantes.';
    } finally {
      button.disabled = false;
    }
  });

  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      await showSession(null);
    } catch {
      status.textContent = 'Não foi possível encerrar a sessão. Tente novamente.';
    } finally {
      logout.disabled = false;
    }
  });

  async function run(action: (version: number) => Promise<void>) {
    if (busy || !userId) return;
    busy = true;
    controls.forEach(button => { button.disabled = true; });
    const version = authVersion;
    try {
      await action(version);
    } catch (error) {
      if (version !== authVersion) return;
      if ((error as { code?: string }).code === '42501') {
        form.hidden = true;
        workspace.hidden = true;
        checkAccess.hidden = false;
        status.textContent = 'Esta conta está sem acesso ao banco de questões.';
      } else {
        status.textContent = 'Não foi possível conectar ao banco de questões. Tente novamente.';
      }
    } finally {
      busy = false;
      controls.forEach(button => { button.disabled = false; });
    }
  }

  async function loadQuestion(version: number) {
    status.textContent = 'Carregando questão…';
    const { data, error } = await client.rpc('student_next_question', { p_module: practice.module, p_review: practice.review });
    if (version !== authVersion) return;
    if (error) throw error;
    question = data as Question | null;
    form.hidden = !question;
    if (!question) {
      status.textContent = practice.review ? 'Você não tem erros para revisar nesta seleção.' : 'Nenhuma questão disponível nesta matéria.';
      return;
    }

    get('[data-source]').textContent = question.source;
    prompt.textContent = question.prompt;
    choices.replaceChildren(...question.options.map((option, index) => {
      const label = document.createElement('label');
      label.className = 'choice';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'choice';
      input.value = String(index);
      input.required = true;
      label.append(input, document.createTextNode(option));
      return label;
    }));
    feedback.hidden = true;
    next.hidden = true;
    submit.hidden = false;
    status.textContent = '';
    prompt.focus();
  }

  function selectPractice(review: boolean) {
    void run(async version => {
      practice = { module: module.value || null, review };
      get('[data-mode]').textContent = review ? 'Revisão de erros' : 'Treino por matéria';
      question = null;
      form.hidden = true;
      await loadQuestion(version);
    });
  }

  get('[data-train]').addEventListener('click', () => selectPractice(false));
  get('[data-review]').addEventListener('click', () => selectPractice(true));
  checkAccess.addEventListener('click', () => {
    void run(async version => {
      status.textContent = 'Consultando seu acesso…';
      await loadDashboard(version);
      if (version === authVersion && !workspace.hidden) status.textContent = '';
    });
  });
  next.addEventListener('click', () => void run(loadQuestion));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const active = question;
    const value = new FormData(form).get('choice');
    if (!active || typeof value !== 'string' || submit.hidden) return;

    void run(async version => {
      const { data, error } = await client.rpc('student_answer', { p_question_id: active.id, p_choice: Number(value) });
      if (version !== authVersion) return;
      if (error) throw error;
      const answer = data as Correction;
      choices.querySelectorAll<HTMLInputElement>('input').forEach(input => {
        input.disabled = true;
        input.parentElement?.classList.toggle('is-correct', Number(input.value) === answer.correctIndex);
      });
      get('[data-verdict]').textContent = answer.correct ? 'Você acertou.' : `Resposta correta: ${active.options[answer.correctIndex]}`;
      get('[data-explanation]').textContent = answer.explanation;
      feedback.hidden = false;
      submit.hidden = true;
      next.hidden = false;
      status.textContent = '';
      await loadDashboard(version);
    });
  });
}
