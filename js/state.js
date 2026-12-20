/* 班费公示平台 · 全局状态、角色判断、统计与主题应用 */
function applyPrimaryTheme(themeId){
  const t = THEMES[themeId] || THEMES.orange;
  const isDark = document.body.classList.contains('dark-mode');
  const c = isDark ? t.dark : t.light;
  document.documentElement.style.setProperty('--orange', c.main);
  document.documentElement.style.setProperty('--orange-dark', c.dark);
  document.documentElement.style.setProperty('--orange-soft', c.soft);
  document.body.style.setProperty('--orange', c.main);
  document.body.style.setProperty('--orange-dark', c.dark);
  document.body.style.setProperty('--orange-soft', c.soft);
}

function applyRadius(size){
  const r = RADIUS_MAP[size] || RADIUS_MAP.md;
  const rs = RADIUS_SM_MAP[size] || RADIUS_SM_MAP.md;
  document.documentElement.style.setProperty('--radius', r);
  document.documentElement.style.setProperty('--radius-sm', rs);
}

function applyMotion(enabled){
  if (enabled) document.body.classList.remove('reduce-motion');
  else document.body.classList.add('reduce-motion');
}

function loadSettings(){
  const primaryId = localStorage.getItem('theme_primary') || 'orange';
  const radius = localStorage.getItem('theme_radius') || 'md';
  const motion = localStorage.getItem('theme_motion') !== 'off';
  applyPrimaryTheme(primaryId);
  applyRadius(radius);
  applyMotion(motion);
}
let DB = { semesters: [], accounts: [], records: [], applications: [], feedbacks: [], logs: [], oplogs: [], settings: { class_name: '高二(1)班', notice: '' } };
let state = {
  view: 'home',
  currentSemesterId: null,
  noticeAck: false,
  user: null,
  editingId: null,
  applyingId: null,
  filters: { type: 'all', month: 'all', keyword: '', start: '', end: '' },
  history: ['home'],
  inboxTab: 'applications',
  _invUrl: null,
  _invDataUrl: null,
  _invLoading: false
};

const isVisitor = () => !state.user;
const isKeeper = () => state.user && state.user.role === ROLE_KEEPER;
const isAdmin = () => state.user && state.user.role === ROLE_ADMIN;
const canManageFlow = () => state.user && (isKeeper() || isAdmin());
const isLoggedIn = () => !!state.user;

const curSem = () => {
  if (state.currentSemesterId) {
	const found = DB.semesters.find(s => s.id === state.currentSemesterId);
	if (found) return found;
  }
  return DB.semesters[0] || null;
};

function stats(semId) {
  const recs = DB.records.filter(r => r.semester_id === semId);
  const income = recs.filter(r => r.type === 'income' && !r.pending_delete).reduce((s, r) => s + Number(r.amount || 0), 0);
  const expense = recs.filter(r => r.type === 'expense' && !r.pending_delete).reduce((s, r) => s + Number(r.amount || 0), 0);
  const sem = DB.semesters.find(s => s.id === semId);
  return { income, expense, balance: Number(sem ? sem.start_balance : 0) + income - expense };
}
const historyTotal = () => {
  if (!DB.semesters.length) return 0;
  const base = Number(DB.semesters[0].start_balance || 0);
  const flow = DB.records.filter(r => !r.pending_delete).reduce((s, r) => {
	const amt = Number(r.amount || 0);
	return s + (r.type === 'income' ? amt : -amt);
  }, 0);
  return base + flow;
};
const recordsOf = semId => DB.records.filter(r => r.semester_id === semId);
const monthOf = d => (d ? String(d).slice(0, 7) : '');

function getUnreadCount() {
  if (!state.user) return 0;
  const key = 'inbox_last_seen_' + state.user.studentId;
  const lastSeen = Number(localStorage.getItem(key) || 0);
  let count = 0;
  if (isAdmin()) {
	count += DB.applications.filter(a => a.status === 'pending' && (a.time || 0) > lastSeen).length;
	count += DB.feedbacks.filter(f => f.status === 'pending' && (f.created_at || 0) > lastSeen).length;
  } else if (isKeeper()) {
	count += DB.applications.filter(a => a.applicant_student_id === state.user.studentId && a.status !== 'pending' && (a.time || 0) > lastSeen).length;
	count += DB.feedbacks.filter(f => f.submitter_id === state.user.studentId && f.status === 'public' && f.admin_reply && (f.updated_at || f.created_at || 0) > lastSeen).length;
  } else {
	count += DB.feedbacks.filter(f => f.submitter_id === state.user.studentId && f.status === 'public' && f.admin_reply && (f.updated_at || f.created_at || 0) > lastSeen).length;
  }
  return count;
}

function updateRedDots() {
  const count = getUnreadCount();
  const show = count > 0;
  const text = count > 9 ? '9+' : String(count);
  ['inboxDot', 'toolMainDot'].forEach(id => {
	const el = document.getElementById(id);
	if (!el) return;
	if (show) { el.textContent = text; el.classList.remove('hidden'); }
	else { el.classList.add('hidden'); }
  });
}

function markInboxSeen() {
  if (!state.user) return;
  try { localStorage.setItem('inbox_last_seen_' + state.user.studentId, String(Date.now())); } catch(e){}
}

function toggleTheme() {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  document.documentElement.style.background = isDark ? '#1C1A18' : '';
  document.documentElement.style.colorScheme = isDark ? 'dark' : '';
  const primaryId = localStorage.getItem('theme_primary') || 'orange';
  applyPrimaryTheme(primaryId);
}
function loadTheme() {
  if (localStorage.getItem('theme') === 'dark' && !document.body.classList.contains('dark-mode')) {
	document.body.classList.add('dark-mode');
  }
}
