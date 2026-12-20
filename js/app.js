/* 班费公示平台 · 启动流程、路由、登录与全局事件 */
let _bootIdx = 0;
let _bootTimer = null;
function startBootTicker(){
  if (_bootTimer) return;
  _bootTimer = setInterval(() => {
	const msgEl = document.getElementById('bootTextMsg');
	if (!msgEl) { stopBootTicker(); return; }
	_bootIdx++;
	if (_bootIdx >= BOOT_TEXTS.length) {
	  stopBootTicker();
	  msgEl.textContent = BOOT_TEXTS[0];
	  return;
	}
	msgEl.textContent = BOOT_TEXTS[_bootIdx];
  }, 780);
}
function stopBootTicker(){
  if (_bootTimer) { clearInterval(_bootTimer); _bootTimer = null; }
}
startBootTicker();

function scrollToTop(){
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  catch(e) { window.scrollTo(0, 0); }
}
window.addEventListener('scroll', () => {
  const btn = document.getElementById('backTop');
  if (!btn) return;
  if (window.scrollY > 320) btn.classList.add('show');
  else btn.classList.remove('show');
}, { passive: true });

function toggleToolFab(){
  const fab = document.getElementById('toolFab');
  if (fab) fab.classList.toggle('open');
}
document.addEventListener('click', e => {
  const fab = document.getElementById('toolFab');
  if (!fab) return;
  if (!fab.contains(e.target)) fab.classList.remove('open');
});
function closeToolFab(){
  const fab = document.getElementById('toolFab');
  if (fab) fab.classList.remove('open');
}
function openInboxFromFab(){
  closeToolFab();
  if (!state.user) { openLogin(); return; }
  go('inbox');
}
function go(view, push = true) {
  if (push) state.history.push(state.view);
  state.view = view;
  if (view === 'inbox' && state.user) { markInboxSeen(); }
  render();
  try {
	if (push) history.pushState({ v: view }, '', '#' + view);
	else history.replaceState({ v: view }, '', '#' + view);
  } catch (e) { }
}
window.addEventListener('popstate', function () {
  if (state.history.length > 1) { state.view = state.history.pop(); }
  else { state.view = 'home'; }
  render();
});
function back() {
  if (state.history.length > 1) { history.back(); }
  else { go('home', false); }
}
function render() {
  const navBack = document.getElementById('navBack');
  const navLabel = document.getElementById('navBackLabel');
  const isHome = state.view === 'home';

  if (state.user && state.view === 'main') {
	navBack.classList.remove('hidden');
	navLabel.textContent = '退出';
	const svg = navBack.querySelector('svg');
	if (svg) svg.style.display = 'none';
  } else if (!isHome) {
	navBack.classList.remove('hidden');
	navLabel.textContent = '返回';
	const svg = navBack.querySelector('svg');
	if (svg) svg.style.display = 'block';
  } else {
	navBack.classList.add('hidden');
  }

  const fab = document.getElementById('toolFab');
  if (fab) fab.classList.toggle('hidden', isHome);
  if (isHome) closeToolFab();

  let title = '班费公示平台';
  if (state.view === 'home') title = '班费公示平台';
  else if (state.view === 'main') {
	if (isVisitor()) title = '访客主页';
	else if (isAdmin()) title = '总管理员主页';
	else if (isKeeper()) title = '生活委员主页';
	else if (isLoggedIn()) title = '班级成员主页';
	else title = '访客主页';
  } else if (state.view === 'records') title = '全部流水';
  else if (state.view === 'edit') title = state.editingId ? '修改记录' : '新增记录';
  else if (state.view === 'admin') title = '管理后台';
  else if (state.view === 'semester') title = '学期管理';
  else if (state.view === 'account') title = '账号管理';
  else if (state.view === 'notice') title = '公告与班级名';
  else if (state.view === 'log') title = '日志';
  else if (state.view === 'inbox') title = isAdmin() ? '审批中心' : '我的信箱';
  else if (state.view === 'feedback') title = '我要反馈';
  document.getElementById('navTitle').textContent = title;

  const isDarkMode = document.body.classList.contains('dark-mode');
  let right = `
	<label class="theme-switch" aria-label="切换昼夜模式">
	  <input type="checkbox" class="theme-switch-input" ${isDarkMode ? 'checked' : ''} onchange="toggleTheme()">
	  <svg viewBox="0 0 69.667 44" xmlns="http://www.w3.org/2000/svg">
		<g transform="translate(3.5 3.5)">
		  <g transform="matrix(1, 0, 0, 1, -3.5, -3.5)" filter="url(#container)">
			<rect id="container" width="60.667" height="35" rx="17.5" transform="translate(3.5 3.5)" fill="#83cbd8"/>
		  </g>
		  <g id="button" transform="translate(2.333 2.333)">
			<g id="sun">
			  <g transform="matrix(1, 0, 0, 1, -5.83, -5.83)" filter="url(#sun-outer)">
				<circle cx="15.167" cy="15.167" r="15.167" transform="translate(5.83 5.83)" fill="#f8e664"/>
			  </g>
			  <g transform="matrix(1, 0, 0, 1, -5.83, -5.83)" filter="url(#sun)">
				<path d="M11.667,0A11.667,11.667,0,1,1,0,11.667,11.667,11.667,0,0,1,11.667,0Z" transform="translate(9.33 9.33)" fill="rgba(246,254,247,0.29)"/>
			  </g>
			  <circle cx="7" cy="7" r="7" transform="translate(8.167 8.167)" fill="#fcf4b9"/>
			</g>
			<g id="moon">
			  <g transform="matrix(1, 0, 0, 1, -31.5, -5.83)" filter="url(#moon)">
				<circle cx="15.167" cy="15.167" r="15.167" transform="translate(31.5 5.83)" fill="#cce6ee"/>
			  </g>
			  <g id="patches" transform="translate(-24.415 -1.009)" fill="#a6cad0">
				<circle cx="2" cy="2" r="2" transform="translate(43.009 4.496)"/>
				<circle cx="2" cy="2" r="2" transform="translate(39.366 17.952)"/>
				<circle cx="1" cy="1" r="1" transform="translate(33.016 8.044)"/>
				<circle cx="1" cy="1" r="1" transform="translate(51.081 18.888)"/>
				<circle cx="1" cy="1" r="1" transform="translate(33.016 22.503)"/>
				<circle cx="1.5" cy="1.5" r="1.5" transform="translate(50.081 10.53)"/>
			  </g>
			</g>
		  </g>
		  <g transform="matrix(1, 0, 0, 1, -3.5, -3.5)" filter="url(#cloud)">
			<path id="cloud" d="M3512.81,173.815a4.463,4.463,0,0,1,2.243.62.95.95,0,0,1,.72-1.281,4.852,4.852,0,0,1,2.623.519c.034.02-.5-1.968.281-2.716a2.117,2.117,0,0,1,2.829-.274,1.821,1.821,0,0,1,.854,1.858c.063.037,2.594-.049,3.285,1.273s-.865,2.544-.807,2.626a12.192,12.192,0,0,1,2.278.892c.553.448,1.106,1.992-1.62,2.927a7.742,7.742,0,0,1-3.762-.3c-1.28-.49-1.181-2.65-1.137-2.624s-1.417,2.2-2.623,2.2a4.172,4.172,0,0,1-2.394-1.206,3.825,3.825,0,0,1-2.771.774c-3.429-.46-2.333-3.267-2.2-3.55A3.721,3.721,0,0,1,3512.81,173.815Z" transform="translate(-3466.47 -160.94)" fill="#fff"/>
		  </g>
		  <g id="stars" transform="translate(3.585 1.325)" fill="#def8ff">
			<path d="M.774,0,.566.559,0,.539.458.933.25,1.492l.485-.361.458.394L1.024.953,1.509.592.943.572Z" transform="matrix(-1, 0.017, -0.017, -1, 24.231, 3.055)"/>
			<path d="M1.341.529.836.472.736,0,.505.46,0,.4.4.729l-.231.46L.605.932l.4.326L.9.786Z" transform="matrix(-0.777, 0.629, -0.629, -0.777, 23.185, 12.358)"/>
			<path d="M.015,1.065.475.9l.285.365L.766.772l.46-.164L.745.494.751,0,.481.407,0,.293.285.658Z" transform="matrix(0.438, 0.899, -0.899, 0.438, 23.177, 29.735)"/>
			<path d="M1.161,1.6,1.059,1,1.574.722.962.607.86,0,.613.572,0,.457.446.881.2,1.454l.516-.274Z" transform="translate(12.677 0.388) rotate(104)"/>
			<path d="M.873,1.648l.114-.62L1.579.945,1.03.62,1.144,0,.706.464.157.139.438.7,0,1.167l.592-.083Z" transform="matrix(-0.07, 0.998, -0.998, -0.07, 11.066, 15.457)"/>
			<path d="M.593,0,.638.724,0,.982l.7.211.045.724.36-.64.7.211L1.342.935,1.7.294,1.063.552Z" transform="translate(8.326 28.061) rotate(11)"/>
			<path d="M.816,0,.5.455,0,.311.323.767l-.312.455.516-.215.323.456L.827.911,1.343.7.839.552Z" transform="translate(5.012 5.962) rotate(172)"/>
			<path d="M1.261,0,.774.571.114.3.487.967,0,1.538.728,1.32l.372.662.047-.749.728-.218L1.215.749Z" transform="translate(2.218 14.616) rotate(169)"/>
		  </g>
		</g>
	  </svg>
	</label>
  `;
  document.getElementById('navRight').innerHTML = right;

  const V = { home: vwHome, main: vwMain, records: vwRecords, edit: vwEdit, admin: vwAdmin, semester: vwSemester, account: vwAccount, notice: vwNotice, log: vwLog, inbox: vwInbox, feedback: vwFeedback };
  const html = (V[state.view] || vwHome)();

  const oldContent = document.getElementById('content');
  const newContent = document.createElement('div');
  newContent.id = 'content';
  newContent.className = 'content-enter';
  newContent.innerHTML = html;
  oldContent.parentNode.replaceChild(newContent, oldContent);

  window.scrollTo(0, 0);
  updateRedDots();
  requestAnimationFrame(() => {
	requestAnimationFrame(() => {
	  newContent.classList.add('active');
	  animateNums();
	});
  });
}

function handleNavLeft() {
  if (state.user && state.view === 'main') { logout(); return; }
  back();
}
async function logout() {
  try { await sb.auth.signOut(); } catch (e) { console.warn('登出失败:', e); }
  state.user = null;
  state.history = ['home'];
  toast('已退出登录', 'info');
  go('home', false);
}

function openLogin(){
  openModal('登录', `
	<div class="form-line"><label>学号</label><input class="field" id="lgId" placeholder="如 20" onkeydown="if(event.key==='Enter')document.getElementById('lgPw').focus()" autocomplete="username"></div>
	<div class="form-line"><label>密码</label><input class="field" id="lgPw" type="password" placeholder="请输入密码" onkeydown="if(event.key==='Enter')doLogin()" autocomplete="current-password"></div>
	<button class="btn btn-primary btn-block" id="loginBtn" onclick="doLogin()">登录</button>
  `, 'm-admin');
}

async function doLogin(){
  const id = document.getElementById('lgId').value.trim();
  const pw = document.getElementById('lgPw').value.trim();
  if (!id || !pw) { toast('请输入学号和密码', 'warn'); return; }
  const email = id + '@banfei.local';
  const btn = document.getElementById('loginBtn');
  try {
	await runWithLoader(btn, LOADER_BARS_HTML + '<span>登录中…</span>', async () => {
	  const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
	  if (error) { throw new Error('学号或密码错误'); }
	  const acc = await apiGetOne('accounts', 'student_id', id, 'student_id,name,role');
	  if (!acc) throw new Error('账号信息缺失，请联系管理员');
	  state.user = { studentId: acc.student_id, role: acc.role, name: acc.name };
	});
	closeModal();
	toast(`欢迎回来，${state.user.name}`, 'success');
	logVisit(state.user.name);
	state.history = ['home'];
	go('main', false);
  } catch (e) { console.error(e); toast(e.message || '登录失败', 'error'); }
}

function enterBrowse() {
  state.user = null;
  logVisit('访客');
  state.noticeAck = false;
  state.history = ['home'];
  go('main', false);
}

function openImg(id) {
  const sem = curSem();
  const r = sem ? recordsOf(sem.id).find(x => x.id === id) : null;
  if (!r || !r.invoice) { toast('该记录无发票图片', 'info'); return; }
  const src = safeImgSrc(r.invoice);
  if (!src) { toast('发票链接无效', 'warn'); return; }
  document.getElementById('imgBody').innerHTML = `
	<button class="modal-close" onclick="closeModal()">×</button>
	<div class="m-tab">发票 / 收据</div>
	<div class="m-strip"></div>
	<div class="m-body" style="padding:16px 14px 14px;">
	  <div class="inv-modal-body">
		<img src="${esc(src)}" alt="发票" onclick="openInvFullscreen('${esc(src)}')">
	  </div>
	  <p style="font-size:12px;color:var(--ink-soft);text-align:center;margin:10px 0 0">${r.date} · 经手：${esc(r.handler)}</p>
	  <p class="inv-modal-full-hint">${icon('lightbulb')} 点击图片可全屏查看并缩放</p>
	</div>
  `;
  document.getElementById('imgBody').className = 'modal';
  openMask('imgMask');
}

function openInvFullscreen(src) {
  const s = safeImgSrc(src);
  if (!s) return;
  const box = document.getElementById('invFullscreen');
  const img = document.getElementById('invFullscreenImg');
  img.src = s;
  img.style.transform = 'scale(1)';
  box.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeInvFullscreen() {
  const box = document.getElementById('invFullscreen');
  box.classList.remove('show');
  document.getElementById('invFullscreenImg').src = '';
  document.body.style.overflow = '';
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
	if (document.getElementById('invFullscreen').classList.contains('show')) {
	  closeInvFullscreen();
	  return;
	}
	closeModal();
  }
});

let _lastLoad = 0;
async function silentRefresh() {
  if (state._refreshing || !DB.semesters.length) return;
  if (document.getElementById('modal').classList.contains('show')) return;
  if (document.getElementById('imgMask').classList.contains('show')) return;
  if (state.view === 'edit' || state.view === 'feedback') return;
  state._refreshing = true;
  topbar('loading');
  try {
	const snap = JSON.stringify([DB.semesters, DB.records, DB.applications, DB.feedbacks, DB.settings]);
	const ok = await loadAllData(true);
	if (ok) {
	  _lastLoad = Date.now();
	  const after = JSON.stringify([DB.semesters, DB.records, DB.applications, DB.feedbacks, DB.settings]);
	  if (after !== snap) {
		if (state.view === 'records') { refreshRecords(); }
		else { render(); }
		toast('数据已更新', 'info');
	  } else {
		updateRedDots();
	  }
	}
  } catch (e) { }
  finally { state._refreshing = false; topbar('done'); }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - _lastLoad > 20000) silentRefresh();
});
setInterval(() => { if (Date.now() - _lastLoad > 60000) silentRefresh(); }, 30000);

window.onload = async function() {
  loadTheme();
  loadSettings();

  const msgEl = document.getElementById('bootTextMsg');
  if (msgEl) msgEl.textContent = '正在唤醒云端数据库（首次访问约需 3~10 秒）';

  const slowTimer = setTimeout(() => {
	stopBootTicker();
	const el = document.getElementById('bootTextMsg');
	if (el) el.textContent = '云端响应较慢，请稍候';
  }, 3000);

  try {
	const { data: { session } } = await sb.auth.getSession();
	if (session && session.user && session.user.email) {
	  const sid = session.user.email.replace('@banfei.local', '');
	  const acc = await apiGetOne('accounts', 'student_id', sid, 'student_id,name,role');
	  if (acc) {
		state.user = { studentId: acc.student_id, role: acc.role, name: acc.name };
		console.log('已恢复登录:', acc.name);
	  } else {
		await sb.auth.signOut();
	  }
	}
  } catch (e) { console.warn('恢复登录态失败:', e); }

  const ok = await loadAllData();
  clearTimeout(slowTimer);

  if (ok) {
	_lastLoad = Date.now();
	document.body.classList.remove('booting');
	stopBootTicker();
	go(state.user ? 'main' : 'home', false);
	console.log('班费平台启动成功！版本 ' + APP_VERSION);
  }
};
