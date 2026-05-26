// ═══════════════ DATA ═══════════════
const DAYS = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
const PRIORITY_LABEL = { alta:'ALTA', media:'MÉDIA', baixa:'BAIXA' };

let currentUser = null;
let tasks = {}; // { 'Segunda-feira': [{id, text, priority, done}] }
let selectedDay = null;

function saveData() {
  if (!currentUser) return;
  localStorage.setItem('tsparation_tasks_' + currentUser, JSON.stringify(tasks));
}

function loadData() {
  if (!currentUser) return;
  const raw = localStorage.getItem('tsparation_tasks_' + currentUser);
  tasks = raw ? JSON.parse(raw) : {};
  DAYS.forEach(d => { if (!tasks[d]) tasks[d] = []; });
}

// ═══════════════ LOGIN ═══════════════
function doLogin() {
  const gmail   = document.getElementById('inp-gmail').value.trim();
  const usuario = document.getElementById('inp-usuario').value.trim();
  const senha   = document.getElementById('inp-senha').value;

  if (!gmail || !usuario || !senha) {
    showLoginError('Preencha todos os campos.');
    return;
  }

  // Busca usuários salvos
  const usersRaw = localStorage.getItem('tsparation_users');
  let users = usersRaw ? JSON.parse(usersRaw) : {};

  const key = gmail.toLowerCase();

  if (users[key]) {
    // usuário existente — valida senha
    if (users[key].senha !== btoa(senha) || users[key].usuario !== usuario) {
      showLoginError('Credenciais inválidas.');
      return;
    }
  } else {
    // novo usuário — cria conta
    users[key] = { gmail, usuario, senha: btoa(senha) };
    localStorage.setItem('tsparation_users', JSON.stringify(users));
  }

  // salva sessão
  localStorage.setItem('tsparation_session', JSON.stringify({ gmail, usuario }));
  startSession({ gmail, usuario });
}

function showLoginError(msg) {
  const el = document.getElementById('login-error');
  el.textContent = msg;
  el.style.display = 'block';
}

function startSession(user) {
  currentUser = user.gmail.toLowerCase();
  loadData();

  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app').classList.add('visible');

  // sidebar info
  document.getElementById('sidebar-name').textContent = user.usuario;
  document.getElementById('sidebar-email').textContent = user.gmail;
  document.getElementById('avatar-initials').textContent = user.usuario.charAt(0).toUpperCase();
  document.getElementById('dash-title').textContent = 'Dashboard de ' + user.usuario;

  renderDays();
}

function doLogout() {
  localStorage.removeItem('tsparation_session');
  location.reload();
}

// check saved session
(function checkSession() {
  const raw = localStorage.getItem('tsparation_session');
  if (raw) {
    try { startSession(JSON.parse(raw)); } catch(e) {}
  }
})();

// ═══════════════ NAVIGATION ═══════════════
function switchPage(p) {
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.sidebar-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('page-' + p).classList.add('active');
  document.getElementById('nav-' + p).classList.add('active');
  if (p === 'stats') renderStats();
}

// ═══════════════ DAYS GRID ═══════════════
function renderDays() {
  const grid = document.getElementById('days-grid');
  grid.innerHTML = '';
  DAYS.forEach(day => {
    const dayTasks = tasks[day] || [];
    const total = dayTasks.length;
    const done  = dayTasks.filter(t => t.done).length;
    const pct   = total ? Math.round(done/total*100) : 0;

    const card = document.createElement('div');
    card.className = 'day-card' + (selectedDay === day ? ' active' : '');
    card.innerHTML = `
      <div class="day-name">${day}</div>
      <div class="day-progress-text">${done}/${total} concluído</div>
      <div class="day-bar"><div class="day-bar-fill" style="width:${pct}%"></div></div>`;
    card.onclick = () => openDay(day);
    grid.appendChild(card);
  });
}

// ═══════════════ TASK DETAIL ═══════════════
function openDay(day) {
  selectedDay = day;
  document.getElementById('detail-title').textContent = day;
  document.getElementById('day-detail').classList.add('open');
  renderTasks();
  renderDays();
  document.getElementById('day-detail').scrollIntoView({ behavior:'smooth', block:'nearest' });
}

function closeDetail() {
  document.getElementById('day-detail').classList.remove('open');
  selectedDay = null;
  renderDays();
}

function renderTasks() {
  const list = document.getElementById('task-list');
  const dayTasks = tasks[selectedDay] || [];
  list.innerHTML = '';

  if (dayTasks.length === 0) {
    list.innerHTML = '<div class="empty-state">Nenhuma tarefa. Adicione sua primeira meta!</div>';
    return;
  }

  dayTasks.forEach((task, i) => {
    const item = document.createElement('div');
    item.className = 'task-item' + (task.done ? ' done' : '');
    item.innerHTML = `
      <div class="priority-dot ${task.priority}"></div>
      <div class="task-text">${escHtml(task.text)}</div>
      <span class="task-priority-badge ${task.priority}">${PRIORITY_LABEL[task.priority]}</span>
      <div class="task-actions">
        <button class="task-btn check" title="Concluir" onclick="toggleTask(${i})">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 8l4 4 8-8"/></svg>
        </button>
        <button class="task-btn del" title="Excluir" onclick="deleteTask(${i})">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 4h10m-7 0V3h4v1M5 4v9h6V4"/></svg>
        </button>
      </div>`;
    list.appendChild(item);
  });
}

function addTask() {
  const input = document.getElementById('new-task-input');
  const text  = input.value.trim();
  if (!text) return;
  const priority = document.getElementById('new-task-priority').value;
  tasks[selectedDay].push({ id: Date.now(), text, priority, done: false });
  input.value = '';
  saveData(); renderTasks(); renderDays();
}

function toggleTask(i) {
  const task = tasks[selectedDay][i];
  task.done = !task.done;
  saveData(); renderTasks(); renderDays();
  if (task.done) launchConfetti();
}

function deleteTask(i) {
  tasks[selectedDay].splice(i, 1);
  saveData(); renderTasks(); renderDays();
}

// ═══════════════ CONFETTI ═══════════════
function launchConfetti() {
  const colors = ['#3b82f6','#60a5fa','#10b981','#f59e0b','#a78bfa','#f472b6','#34d399'];
  for (let n = 0; n < 80; n++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      const startX = 20 + Math.random() * 60;
      const tx = (Math.random() - .5) * 600 + 'px';
      const ty = (300 + Math.random() * 400) + 'px';
      const rot = (Math.random() - .5) * 720 + 'deg';
      const dur = (.8 + Math.random() * 1) + 's';
      const size = (6 + Math.random() * 10) + 'px';
      el.style.cssText = `
        left:${startX}vw; top:${10 + Math.random()*30}vh;
        background:${colors[n % colors.length]};
        width:${size}; height:${size};
        border-radius:${Math.random()>.5?'50%':'2px'};
        --tx:${tx}; --ty:${ty}; --rot:${rot}; --dur:${dur};`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1800);
    }, n * 12);
  }
}

// ═══════════════ STATS ═══════════════
function renderStats() {
  let total = 0, done = 0, alta = 0, media = 0, baixa = 0;
  DAYS.forEach(d => {
    (tasks[d]||[]).forEach(t => {
      total++;
      if (t.done) done++;
      if (t.priority === 'alta') alta++;
      else if (t.priority === 'media') media++;
      else baixa++;
    });
  });

  const pct = total ? Math.round(done/total*100) : 0;

  document.getElementById('stats-grid').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total de Tarefas</div>
      <div class="stat-value">${total}</div>
      <div class="stat-sub">na semana</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Concluídas</div>
      <div class="stat-value" style="color:var(--green)">${done}</div>
      <div class="stat-sub">${pct}% de aproveitamento</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Alta Prioridade</div>
      <div class="stat-value" style="color:var(--red)">${alta}</div>
      <div class="stat-sub">tarefas urgentes</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Pendentes</div>
      <div class="stat-value" style="color:var(--yellow)">${total - done}</div>
      <div class="stat-sub">ainda em aberto</div>
    </div>`;

  // Bar chart
  const chart = document.getElementById('bar-chart');
  chart.innerHTML = '';
  const maxT = Math.max(...DAYS.map(d => (tasks[d]||[]).length), 1);

  DAYS.forEach(day => {
    const dayTasks = tasks[day] || [];
    const t = dayTasks.length;
    const d = dayTasks.filter(x => x.done).length;
    const pctT = t / maxT * 100;
    const pctD = t ? d / t * 100 : 0;
    const shortName = day.replace('-feira','').replace('ção','ç');

    const group = document.createElement('div');
    group.className = 'bar-group';
    group.innerHTML = `
      <div class="bar-wrap">
        <div class="bar total" style="height:${pctT*1.5}px" title="${t} total"></div>
        <div class="bar done-bar" style="height:${pctD*pctT/100*1.5}px;margin-top:2px" title="${d} concluídas"></div>
      </div>
      <div class="bar-label">${shortName.substring(0,3).toUpperCase()}</div>`;
    chart.appendChild(group);
  });

  // Donut
  renderDonut(alta, media, baixa);
}

function renderDonut(alta, media, baixa) {
  const canvas = document.getElementById('donut-canvas');
  const ctx = canvas.getContext('2d');
  const total = alta + media + baixa || 1;
  const data = [
    { label:'Alta',   value: alta,  color:'#ef4444' },
    { label:'Média',  value: media, color:'#f59e0b' },
    { label:'Baixa',  value: baixa, color:'#10b981' },
  ];
  ctx.clearRect(0,0,160,160);
  let start = -Math.PI/2;
  const cx=80, cy=80, r=60, rIn=38;

  data.forEach(d => {
    const angle = (d.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,start,start+angle);
    ctx.closePath();
    ctx.fillStyle = d.color;
    ctx.fill();
    start += angle;
  });

  // hole
  ctx.beginPath();
  ctx.arc(cx,cy,rIn,0,Math.PI*2);
  ctx.fillStyle = '#131a2e';
  ctx.fill();

  // center text
  ctx.fillStyle = '#e8edf5';
  ctx.font = 'bold 22px Syne, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(alta+media+baixa, cx, cy);

  // legend
  document.getElementById('donut-legend').innerHTML = data.map(d =>
    `<div class="legend-item">
      <div class="legend-dot" style="background:${d.color}"></div>
      <span>${d.label}: <strong>${d.value}</strong></span>
    </div>`
  ).join('');
}

// ═══════════════ EXPORT / IMPORT ═══════════════
function exportData() {
  const blob = new Blob([JSON.stringify({ tasks }, null, 2)], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='tsparation_backup.json'; a.click();
  URL.revokeObjectURL(url);
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (imported.tasks) { tasks = imported.tasks; saveData(); renderDays(); alert('Importado com sucesso!'); }
      else alert('Arquivo inválido.');
    } catch { alert('Erro ao importar.'); }
  };
  reader.readAsText(file);
  e.target.value = '';
}

// ═══════════════ UTIL ═══════════════
function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
