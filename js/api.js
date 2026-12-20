/* 班费公示平台 · Supabase 客户端与数据访问 */
/* ============================================================
   Supabase 配置 + Auth 客户端
   ============================================================ */
const SUPABASE_URL = 'https://ejvzxlslfdweqavturmi.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqdnp4bHNsZmR3ZXFhdnR1cm1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2NTU2MzYsImV4cCI6MjEwMzIzMTYzNn0.4UUWXysA20Bi-pwBfcfKMi50Op22530443zKgBxlZwo';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
async function getToken(){
  try {
	const { data: { session } } = await sb.auth.getSession();
	if (session && session.access_token) return session.access_token;
  } catch (e) { console.warn('获取 token 失败:', e); }
  return SUPABASE_KEY;
}

async function fetchWithRetry(url, options = {}, { timeout = 20000, retry = 2 } = {}) {
  let lastErr = null;
  for (let i = 0; i <= retry; i++) {
	try {
	  const controller = new AbortController();
	  const timer = setTimeout(() => controller.abort(), timeout);
	  const r = await fetch(url, { ...options, signal: controller.signal });
	  clearTimeout(timer);
	  return r;
	} catch (e) {
	  lastErr = e;
	  if (i < retry) { await new Promise(res => setTimeout(res, 600 * (i + 1))); }
	}
  }
  throw lastErr || new Error('请求失败');
}

async function apiGet(table, selectFields = '*') {
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?select=${selectFields}&apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}` } });
  if (!r.ok) { const text = await r.text(); throw new Error(`GET ${table} 失败(${r.status}): ${text}`); }
  return r.json();
}
async function apiGetOne(table, field, value, selectFields = '*') {
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?${field}=eq.${encodeURIComponent(value)}&select=${selectFields}&apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}` } });
  if (!r.ok) { const text = await r.text(); throw new Error(`GET ${table} 失败(${r.status}): ${text}`); }
  const rows = await r.json();
  return rows[0] || null;
}
async function apiPost(table, data) {
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, {
	method: 'POST',
	headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
	body: JSON.stringify(data)
  });
  if (!r.ok) { const text = await r.text(); throw new Error(`POST ${table} 失败(${r.status}): ${text}`); }
  try { return await r.json(); } catch { return null; }
}
async function apiPatch(table, id, data, keyField = 'id') {
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?${keyField}=eq.${encodeURIComponent(id)}&apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, {
	method: 'PATCH',
	headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
	body: JSON.stringify(data)
  });
  if (!r.ok) { const text = await r.text(); throw new Error(`PATCH ${table} 失败(${r.status}): ${text}`); }
  try { return await r.json(); } catch { return null; }
}
async function apiDelete(table, id, keyField = 'id') {
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?${keyField}=eq.${encodeURIComponent(id)}&apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, { method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}` } });
  if (!r.ok) { const text = await r.text(); throw new Error(`DELETE ${table} 失败(${r.status}): ${text}`); }
  try { return await r.json(); } catch { return null; }
}
async function apiDeleteByFilter(table, field, value) {
  if (!value) return;
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?${field}=eq.${encodeURIComponent(value)}&apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, { method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}` } });
  if (!r.ok) { const text = await r.text(); throw new Error(`DELETE ${table} 失败(${r.status}): ${text}`); }
  try { return await r.json(); } catch { return null; }
}
async function apiDeleteAll(table) {
  const token = await getToken();
  const url = `${SUPABASE_URL}/rest/v1/${table}?id=neq.null&apikey=${SUPABASE_KEY}`;
  const r = await fetchWithRetry(url, { method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${token}` } });
  if (!r.ok) { const text = await r.text(); throw new Error(`DELETE ${table} 失败(${r.status}): ${text}`); }
  try { return await r.json(); } catch { return null; }
}
async function addOpLog(action, detail) {
  if (!state.user) return;
  try {
	const logEntry = { time: Date.now(), operator: state.user.name + '(' + state.user.studentId + ')', action: action, detail: detail };
	await apiPost('oplogs', logEntry);
	DB.oplogs.push({ ...logEntry, id: 'local-' + uid() });
  } catch (e) { console.warn('日志记录失败:', e); }
}

async function logVisit(nick) {
  const ua = navigator.userAgent;
  const dev = /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /iPad/.test(ua) ? 'iPad' : '其他设备';
  const role = state.user ? state.user.role : '访客';
  const sem = curSem();
  const logEntry = { nickname: nick, role: role, device: dev, ip: '本地（静态托管）', time: Date.now(), semester: sem ? sem.id : null };
  try { await apiPost('logs', logEntry); DB.logs.push({ ...logEntry, id: 'local-' + uid() }); } catch (e) { console.warn('访问日志记录失败:', e); }
}

async function loadAllData(silent = false) {
  const maxAttempt = 3;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxAttempt; attempt++) {
	try {
	  const batch1 = await Promise.allSettled([
		apiGet('semesters'),
		apiGet('records'),
		apiGet('settings')
	  ]);
	  await new Promise(r => setTimeout(r, 120));

	  const batch2 = await Promise.allSettled([
		apiGet('accounts', 'student_id,name,role'),
		apiGet('applications'),
		apiGet('feedbacks')
	  ]);
	  await new Promise(r => setTimeout(r, 120));

	  const batch3 = await Promise.allSettled([
		apiGet('logs'),
		apiGet('oplogs')
	  ]);

	  const results = [
		batch1[0], batch2[0], batch1[1], batch2[1], batch2[2], batch3[0], batch3[1], batch1[2]
	  ];

	  const critical = ['semesters', 'records', 'settings'];
	  const names = ['semesters','accounts','records','applications','feedbacks','logs','oplogs','settings'];
	  const failed = [];
	  results.forEach((r, i) => { if (r.status === 'rejected') failed.push(names[i]); });

	  const criticalFailed = failed.filter(n => critical.includes(n));
	  if (criticalFailed.length > 0) { throw new Error(`关键表加载失败：${criticalFailed.join(', ')}`); }

	  const [sems, accs, recs, apps, fbs, logs, oplogs, set] = results.map(r => r.status === 'fulfilled' ? r.value : []);

	  DB.semesters = sems || [];
	  DB.accounts = accs || [];
	  DB.records = recs || [];
	  DB.applications = apps || [];
	  DB.feedbacks = fbs || [];
	  DB.logs = logs || [];
	  DB.oplogs = oplogs || [];
	  if (set && set.length) DB.settings = set[0];

	  if (DB.semesters.length > 0) {
		const saved = localStorage.getItem('currentSemesterId');
		if (saved && DB.semesters.some(s => s.id === saved)) { state.currentSemesterId = saved; }
		else { state.currentSemesterId = DB.semesters[0].id; }
	  }
	  return true;

	} catch (e) {
	  lastErr = e;
	  console.warn(`第 ${attempt}/${maxAttempt} 次加载失败:`, e.message);
	  if (attempt < maxAttempt) {
		if (!silent) {
		  const msgEl = document.getElementById('bootTextMsg');
		  if (msgEl) msgEl.textContent = `云端响应较慢，正在重试 (${attempt}/${maxAttempt - 1})`;
		}
		await new Promise(res => setTimeout(res, 800 * attempt));
		continue;
	  }
	}
  }

  console.error('加载数据失败:', lastErr);
  if (!silent) {
	const isDark = document.body.classList.contains('dark-mode');
	document.getElementById('content').innerHTML = `
	<div class="err-tv-card">
	  <div class="tv-frame">
		<div class="main_wrapper tv-themed ${isDark ? 'on-dark' : ''}">
		  <div class="main">
			<div class="antenna">
			  <div class="antenna_shadow"></div>
			  <div class="a1"></div><div class="a1d"></div>
			  <div class="a2"></div><div class="a2d"></div>
			  <div class="a_base"></div>
			</div>
			<div class="tv">
			  <div class="cruve">
				<svg class="curve_svg" version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 189.929 189.929">
				  <path d="M70.343,70.343c-30.554,30.553-44.806,72.7-39.102,115.635l-29.738,3.951C-5.442,137.659,11.917,86.34,49.129,49.13C86.34,11.918,137.664-5.445,189.928,1.502l-3.95,29.738C143.041,25.54,100.895,39.789,70.343,70.343z"/>
				</svg>
			  </div>
			  <div class="display_div">
				<div class="screen_out">
				  <div class="screen_out1">
					<div class="screen">
					  <span class="notfound_text">NOT FOUND</span>
					</div>
				  </div>
				</div>
			  </div>
			  <div class="lines">
				<div class="line1"></div><div class="line2"></div><div class="line3"></div>
			  </div>
			  <div class="buttons_div">
				<div class="b1"><div></div></div>
				<div class="b2"></div>
				<div class="speakers">
				  <div class="g1"><div class="g11"></div><div class="g12"></div><div class="g13"></div></div>
				  <div class="g"></div><div class="g"></div>
				</div>
			  </div>
			</div>
			<div class="bottom">
			  <div class="base1"></div><div class="base2"></div><div class="base3"></div>
			</div>
		  </div>
		  <div class="text_404">
			<div class="text_4041">4</div>
			<div class="text_4042">0</div>
			<div class="text_4043">4</div>
		  </div>
		</div>
	  </div>
	  <div class="err-text">
		<div class="title">${icon('warning')} 连接云端失败</div>
		<div class="detail">${esc(lastErr ? lastErr.message : '未知错误')}</div>
		<div class="hint">如果这是你今天第一次打开，可能是云端数据库刚从休眠中唤醒。<br>稍等几秒再试一次通常就能成功。</div>
		<div class="err-btns">
		  <button class="primary" onclick="retryLoad()">立即重试</button>
		  <button class="ghost" onclick="location.reload()">刷新页面</button>
		</div>
	  </div>
	</div>`;
  }
  return false;
}

async function retryLoad() {
  document.getElementById('content').innerHTML = `
	<div class="boot-loading">
	  <span class="boot-loader-orig" aria-hidden="true"></span>
	  <div class="boot-text">
		<span id="bootTextMsg">正在重新连接云端数据库</span><span class="boot-dots"><i>.</i><i>.</i><i>.</i></span>
	  </div>
	</div>`;
  const ok = await loadAllData();
  if (ok) {
	_lastLoad = Date.now();
	document.body.classList.remove('booting');
	stopBootTicker();
	go(state.user ? 'main' : 'home', false);
  }
}
