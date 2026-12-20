/* 班费公示平台 · 主页、流水列表与筛选 */
function vwMain() {
  const sem = curSem();
  if (!sem) {
	if (isAdmin()) {
	  return `<div class="mt">还没有学期数据</div><div class="sub">请先到管理后台创建一个学期</div>
			<div class="func" style="margin-top:18px"><button class="btn btn-blue btn-block" onclick="go('admin')">${icon('settings')}进入管理后台</button></div>`;
	}
	return `<div class="mt">还没有学期数据</div><div class="sub">请联系管理员在后台添加学期</div>`;
  }
  let func = '';
  if (canManageFlow()) {
	const pending = DB.applications.filter(a => a.applicant_student_id === state.user.studentId && a.status === 'pending').length;
	const myAppsLabel = isAdmin() ? '审批申请' : '我的申请';
	func = `<div class="func">
	<button class="action-btn teal" onclick="newRecord()">
	  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
	  新增记录
	</button>
	<button class="action-btn sunflower" onclick="state.inboxTab = 'applications'; go('inbox')">
	  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>
	  ${myAppsLabel}${pending ? ` (${pending})` : ''}
	</button>
	</div>`;
	if (isAdmin()) {
	  func += `<div class="func" style="margin-top:8px"><button class="btn btn-blue" onclick="go('admin')">${icon('settings')}管理后台</button></div>`;
	}
  }
  const recent = recordsOf(sem.id).filter(r => !r.pending_delete).slice()
	.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created_at || 0) - (a.created_at || 0))
	.slice(0, 6);
  const feedbackSection = renderPublicFeedbacks();

  let feedbackBtn = '';
  if (!isAdmin()) {
	feedbackBtn = `<div style="display:flex;justify-content:flex-end;margin:0 0 3px;"><button class="btn btn-feedback" onclick="go('feedback')">${icon('chat')}我要反馈</button></div>`;
  }

  return `
  <div class="mt">欢迎来到 <span class="cls">${esc(DB.settings.class_name)}</span> 班费公示平台</div>
  ${noticeCard()}
  ${func}
  ${semSelect()}
  ${statsHTML(sem.id)}

  <div class="folder">
	<div class="folder-tab">最近流水</div>
	<div class="folder-strip"></div>
	<div class="folder-body">
	  <div class="flow-list">${(recent.length ? recent.map((r, i) => flowHTML(r, i)).join('') : emptyBox('coin-stack', '本学期暂无记录'))}</div>
	</div>
  </div>

  <div class="action-row">
	<button class="action-btn teal" onclick="go('records')">
	  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>
	  查看全部
	</button>
	${isLoggedIn() ? `<button class="action-btn sunflower" onclick="openExportDialog()">
	  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
	  导出数据
	</button>` : ''}
  </div>

  ${pencilDivider()}

  ${feedbackBtn}
  ${feedbackSection}
  `;
}

function vwRecords() {
  const sem = curSem();
  if (!sem) return emptyBox('calendar', '暂无学期');
  const months = Array.from(new Set(recordsOf(sem.id).map(r => monthOf(r.date)).filter(Boolean))).sort();
  const f = state.filters;
  const recs = getFilteredRecords();
  const monthChips = `<span class="chip ${f.month === 'all' ? 'on' : ''}" onclick="setMonth('all')">全部月份</span>` +
	months.map(m => `<span class="chip ${f.month === m ? 'on' : ''}" onclick="setMonth('${m}')">${m.slice(5)}月</span>`).join('');
  return `
  <div class="mt" style="font-size:16px;margin-bottom:14px">全部流水明细</div>
  ${semSelect()}
  ${statsHTML(sem.id)}

  <div class="filters">
	<div class="search-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>
	<input class="field" id="kw" placeholder="搜索用途关键词…" value="${esc(f.keyword)}" oninput="f_keyword(this.value)"></div>
	<div class="filter-row"><span class="chip ${f.type === 'all' ? 'on' : ''}" onclick="setType('all')">全部</span><span class="chip ${f.type === 'income' ? 'on' : ''}" onclick="setType('income')">仅收入</span><span class="chip ${f.type === 'expense' ? 'on' : ''}" onclick="setType('expense')">仅支出</span></div>
	<div class="filter-row">${monthChips}</div>
	<div class="filter-row"><input class="field" type="date" id="ds" value="${f.start}" onchange="f_start(this.value)"><span style="color:var(--ink-soft)">至</span><input class="field" type="date" id="de" value="${f.end}" onchange="f_end(this.value)"><button class="btn btn-ghost btn-sm" onclick="resetDate()">清除</button></div>
  </div>

  <div class="folder">
	<div class="folder-tab">全部流水</div>
	<div class="folder-strip"></div>
	<div class="folder-body" id="recordsListCard">
	  <div class="flow-list">${recs.map((r, i) => flowHTML(r, i)).join('')}</div>
	  ${recs.length ? '' : emptyBox('search', '没有符合条件的记录')}
	</div>
  </div>`;
}

function getFilteredRecords() {
  const sem = curSem();
  if (!sem) return [];
  const f = state.filters;
  let recs = recordsOf(sem.id);
  if (f.type !== 'all') recs = recs.filter(r => r.type === f.type);
  if (f.month !== 'all') recs = recs.filter(r => monthOf(r.date) === f.month);
  if (f.keyword) recs = recs.filter(r => (r.purpose || '').includes(f.keyword));
  if (f.start) recs = recs.filter(r => r.date >= f.start);
  if (f.end) recs = recs.filter(r => r.date <= f.end);
  return recs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function f_keyword(v) { state.filters.keyword = v; refreshRecords(); }
function f_start(v) { state.filters.start = v; refreshRecords(); }
function f_end(v) { state.filters.end = v; refreshRecords(); }
function setType(t) { state.filters.type = t; refreshRecords(); }
function setMonth(m) { state.filters.month = m; refreshRecords(); }
function resetDate() { state.filters.start = ''; state.filters.end = ''; refreshRecords(); }
function refreshRecords() {
  if (state.view !== 'records') return;
  const card = document.getElementById('recordsListCard');
  if (!card) { render(); return; }
  const recs = getFilteredRecords();
  card.innerHTML = `<div class="flow-list">${recs.map((r, i) => flowHTML(r, i)).join('')}</div>${recs.length ? '' : emptyBox('search', '没有符合条件的记录')}`;
}
function switchSem(id) {
  state.currentSemesterId = id;
  localStorage.setItem('currentSemesterId', id);
  state.filters = { type: 'all', month: 'all', keyword: '', start: '', end: '' };
  render();
}
