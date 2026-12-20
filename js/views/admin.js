/* 班费公示平台 · 管理后台子页面 */
function vwAdmin() {
  if (!isAdmin()) { toast('当前身份无权限操作', 'warn'); go('main', false); return ''; }
  const recCnt = DB.records.filter(r => !r.pending_delete).length;
  const accCnt = DB.accounts.length;
  const pend = DB.applications.filter(a => a.status === 'pending').length;
  const item = (ico, t, d, fn) => `<div class="menu-item" onclick="${fn}"><div class="mi-ico">${ico}</div><div><div class="mi-t">${t}</div><div class="mi-d">${d}</div></div><div class="arrow">›</div></div>`;
  const I = {
	sem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/></svg>',
	acc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><path d="M16 11l2 2 4-4"/></svg>',
	note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>',
	log: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2 6 4-12 2 6h6"/></svg>',
	data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'
  };
  return `
  <div class="mt" style="font-size:16px">${icon('settings')} 管理后台</div>
  <div class="menu" style="margin-top:14px">
  ${item(I.sem, '学期管理', '添加/切换/删除学期', "go('semester')")}
  ${item(I.acc, '账号管理', accCnt + ' 个账号', "go('account')")}
  ${item(I.note, '公告与班级名', '编辑通知', "go('notice')")}
  ${item(I.log, '日志查看', '访问与操作日志', "go('log')")}
  ${item(I.data, '数据管理', recCnt + ' 条记录', "openDataMgr()")}
  ${pend ? item(I.note, '删除申请审批', pend + ' 条待处理', "go('inbox')") : ''}
  </div>`;
}

function openDataMgr() {
  openModal('数据管理', `
  <p style="font-size:13px;color:var(--ink-soft)">清空后所有流水记录将被删除，操作不可撤销。学期、账号、设置将保留。</p>
  <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
	<button class="btn btn-red btn-block" onclick="clearRecords()">清空全部流水记录</button>
	<button class="btn btn-ghost btn-block" onclick="closeModal()">关闭</button>
  </div>`);
}
async function clearRecords() {
  confirmAction('清空全部流水', '确定清空<b>全部</b>流水记录？该操作不可撤销，学期、账号、设置将保留。', '确认清空', true, async () => {
	if (!busyStart()) return;
	try {
	  await apiDeleteAll('records');
	  DB.records = [];
	  await addOpLog('清空记录', '清空了全部流水记录');
	  toast('已清空全部流水记录', 'success');
	  render();
	} catch (e) { toast('清空失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

function vwSemester() { if (!isAdmin()) return emptyBox('lock-closed', '暂无权限查看此页面'); return `<div class="mt" style="font-size:16px">${icon('calendar')} 学期管理</div><div class="card" style="margin-top:14px">${DB.semesters.map(s => `<div class="kv"><div class="k"><div class="n">${esc(s.name)} ${s.is_current ? '<span class="tag inv">当前</span>' : ''}</div><div class="s">起始余额 ¥${fmtMoney(s.start_balance)} · ${recordsOf(s.id).length} 条记录</div></div><button class="btn btn-ghost btn-xs" onclick="editSem('${s.id}')">编辑</button><button class="btn btn-ghost btn-xs" onclick="setCurSem('${s.id}')">设为当前</button><button class="btn btn-red btn-xs" onclick="delSem('${s.id}')">删除</button></div>`).join('')}<button class="btn btn-primary btn-block" style="margin-top:12px" onclick="addSem()">+ 新增学期</button></div>`; }
function addSem() {
  if (!isAdmin()) return;
  let defaultBal = '';
  if (DB.semesters.length > 0) {
	const last = DB.semesters[DB.semesters.length - 1];
	if (last) { defaultBal = stats(last.id).balance; }
  }
  const valAttr = (defaultBal === '' || defaultBal === null || isNaN(defaultBal)) ? '' : ` value="${defaultBal}"`;
  openModal('新增学期', `<div class="form-line"><label>学期名称</label><input class="field" id="sn" placeholder="如：高二下"></div><div class="form-line"><label>起始余额</label><input class="field" id="sb" type="number" step="0.01" placeholder="0"${valAttr}><div style="font-size:12px;color:var(--ink-soft);margin-top:4px;">已自动填入上一学期期末余额，可手动修改</div></div><div style="display:flex;gap:10px"><button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button><button class="btn btn-primary btn-block" onclick="saveSem(null)">创建</button></div>`);
}
function editSem(id) { const s = DB.semesters.find(x => x.id === id); if (!s) return; openModal('编辑学期', `<div class="form-line"><label>学期名称</label><input class="field" id="sn" value="${esc(s.name)}"></div><div class="form-line"><label>起始余额</label><input class="field" id="sb" type="number" step="0.01" value="${s.start_balance}"></div><div style="display:flex;gap:10px"><button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button><button class="btn btn-primary btn-block" onclick="saveSem('${id}')">保存</button></div>`); }
async function saveSem(id) {
  const name = document.getElementById('sn').value.trim();
  const bal = parseFloat(document.getElementById('sb').value) || 0;
  if (!name) { toast('请填写学期名称', 'warn'); return; }
  if (name.length > 30) { toast('学期名称不能超过30个字符', 'warn'); return; }
  if (!busyStart()) return;
  try {
	if (id) {
	  await apiPatch('semesters', id, { name, start_balance: bal });
	  const sem = DB.semesters.find(s => s.id === id);
	  if (sem) { sem.name = name; sem.start_balance = bal; }
	} else {
	  const newSem = { id: uid(), name, start_balance: bal, is_current: false };
	  await apiPost('semesters', newSem);
	  DB.semesters.push(newSem);
	}
	closeModal();
	toast(id ? '学期已更新' : '学期已创建', 'success');
	render();
  } catch (e) { toast('操作失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}
async function setCurSem(id) {
  switchSem(id);
  const staleIds = DB.semesters.filter(s => s.is_current && s.id !== id).map(s => s.id);
  DB.semesters = DB.semesters.map(s => ({ ...s, is_current: s.id === id }));
  try {
	for (const sid of staleIds) { await apiPatch('semesters', sid, { is_current: false }); }
	await apiPatch('semesters', id, { is_current: true });
  } catch (e) { console.warn('同步当前学期标记失败:', e); }
}
async function delSem(id) {
  const s = DB.semesters.find(x => x.id === id);
  if (!s) return;
  const cnt = recordsOf(id).length;
  confirmAction('删除学期', `确定删除学期「<b>${esc(s.name)}</b>」？该学期下 <b>${cnt}</b> 条记录将一并删除，且不可恢复。`, '确认删除', true, async () => {
	if (!busyStart()) return;
	try {
	  await apiDelete('semesters', id);
	  await apiDeleteByFilter('records', 'semester_id', id);
	  DB.semesters = DB.semesters.filter(x => x.id !== id);
	  DB.records = DB.records.filter(r => r.semester_id !== id);
	  if (state.currentSemesterId === id) {
		state.currentSemesterId = DB.semesters[0]?.id || null;
		if (state.currentSemesterId) localStorage.setItem('currentSemesterId', state.currentSemesterId);
	  }
	  render();
	  toast('学期已删除', 'success');
	} catch (e) { toast('删除失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

function vwAccount() { if (!isAdmin()) return emptyBox('lock-closed', '暂无权限查看此页面'); return `<div class="mt" style="font-size:16px">${icon('person')} 账号管理</div><div class="card" style="margin-top:14px">${DB.accounts.map(a => `<div class="kv"><div class="k"><div class="n">${esc(a.name)}</div><div class="s">学号 ${esc(a.student_id)} · ${a.role}</div></div><button class="btn btn-ghost btn-xs" onclick="editAcc('${a.student_id}')">编辑</button>${a.student_id !== '00' ? `<button class="btn btn-red btn-xs" onclick="delAcc('${a.student_id}')">删除</button>` : ''}</div>`).join('')}<button class="btn btn-primary btn-block" style="margin-top:12px" onclick="addAcc()">+ 新增账号</button></div>`; }
function addAcc() { if (!isAdmin()) return; openModal('新增账号', `
  <p style="font-size:14px;color:var(--ink-soft);line-height:1.75;margin:0 0 14px;">由于安全策略限制，新增账号需前往 Supabase 后台操作：</p>
  <ol style="font-size:13px;color:var(--ink-soft);line-height:1.9;padding-left:20px;margin:0 0 18px;">
	<li>进入 Supabase 后台 → Authentication → Users</li>
	<li>点击 <b>Add user</b> → <b>Create new user</b></li>
	<li>邮箱填 <code style="background:rgba(0,0,0,.06);padding:2px 6px;border-radius:4px;">学号@banfei.local</code>，密码填 <code style="background:rgba(0,0,0,.06);padding:2px 6px;border-radius:4px;">123456</code></li>
	<li>在 SQL Editor 执行关联语句（见下）</li>
  </ol>
  <div style="background:rgba(0,0,0,.04);padding:12px;border-radius:6px;font-size:12px;color:var(--ink-soft);line-height:1.7;word-break:break-all;margin-bottom:18px;">
	update accounts a set auth_id = u.id<br>
	from auth.users u<br>
	where u.email = a.student_id || '@banfei.local'<br>
	and a.auth_id is null;
  </div>
  <button class="btn btn-ghost btn-block" onclick="closeModal()">知道了</button>
`); }
function editAcc(sid) { if (!isAdmin()) return; accForm(sid); }
function accForm(sid) {
  if (!isAdmin()) return;
  const a = sid ? DB.accounts.find(x => x.student_id === sid) : null;
  if (!a) return;
  const isSelf = sid === '00';
  const roleOpts = (sel) => ['总管理员', '生活委员', '普通同学'].map(r => `<option ${r === sel ? 'selected' : ''}>${r}</option>`).join('');
  openModal('编辑账号', `
	<div class="form-line"><label>姓名</label><input class="field" id="an" value="${esc(a.name)}" maxlength="20"></div>
	<div class="form-line"><label>学号（不可修改）</label><input class="field" value="${esc(a.student_id)}" readonly style="opacity:.6"></div>
	<div class="form-line"><label>角色</label><select class="field" id="ar" ${isSelf ? 'disabled' : ''}>${roleOpts(a.role)}</select>${isSelf ? '<div style="font-size:12px;color:var(--ink-soft);margin-top:4px;">超级管理员角色不可修改</div>' : ''}</div>
	<div style="display:flex;gap:10px"><button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button><button class="btn btn-primary btn-block" onclick="saveAcc('${sid}')">保存</button></div>
  `);
}
async function saveAcc(sid) {
  if (!isAdmin()) return;
  const name = document.getElementById('an').value.trim();
  const role = document.getElementById('ar').value;
  if (!name) { toast('请填写姓名', 'warn'); return; }
  if (!busyStart()) return;
  try {
	await apiPatch('accounts', sid, { name, role }, 'student_id');
	const acc = DB.accounts.find(x => x.student_id === sid);
	if (acc) { acc.name = name; acc.role = role; }
	closeModal();
	render();
	toast('账号已更新', 'success');
  } catch (e) { toast('操作失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}
async function delAcc(sid) {
  if (!isAdmin()) return;
  if (sid === '00') { toast('超级管理员不可删除', 'warn'); return; }
  const acc = DB.accounts.find(x => x.student_id === sid);
  confirmAction('删除账号', `确定删除账号「<b>${acc ? esc(acc.name) : sid}</b>」？<br><span style="font-size:12px;color:#8A6A22;">${icon('warning')} 需同时到 Supabase 后台 Authentication → Users 删除对应的 Auth 用户</span>`, '删除', true, async () => {
	if (!busyStart()) return;
	try {
	  await apiDelete('accounts', sid, 'student_id');
	  DB.accounts = DB.accounts.filter(x => x.student_id !== sid);
	  render();
	  toast('账号已删除（记得去后台删 Auth 用户）', 'success');
	} catch (e) { toast('删除失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

function vwNotice() { if (!isAdmin()) return emptyBox('lock-closed', '暂无权限查看此页面'); return `<div class="mt" style="font-size:16px">${icon('megaphone')} 公告与班级名</div><div class="card" style="margin-top:14px"><div class="form-line"><label>班级名称</label><input class="field" id="cn" maxlength="30" value="${esc(DB.settings.class_name)}"></div><div class="form-line"><label>通知内容</label><textarea class="field" id="nt" rows="4" maxlength="300">${esc(DB.settings.notice || '')}</textarea></div><button class="btn btn-primary btn-block" onclick="saveNotice()">保存</button></div>`; }
async function saveNotice() {
  const className = document.getElementById('cn').value.trim();
  const notice = document.getElementById('nt').value.trim();
  if (!className) { toast('班级名称不能为空', 'warn'); return; }
  const sid = DB.settings && DB.settings.id != null ? DB.settings.id : 1;
  if (!busyStart()) return;
  try {
	await apiPatch('settings', sid, { class_name: className, notice: notice });
	DB.settings.class_name = className;
	DB.settings.notice = notice;
	toast('已保存', 'success');
	render();
  } catch (e) { toast('保存失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}

function vwLog() {
  if (!isAdmin()) return emptyBox('lock-closed', '暂无权限查看此页面');
  const visitLogs = DB.logs.map(l => ({ ...l, _tbl: 'logs', type: '访问', action: '访问了平台' }));
  const opLogs = DB.oplogs.map(l => ({ ...l, _tbl: 'oplogs', type: '操作', action: l.action || '' }));
  const allLogs = [...visitLogs, ...opLogs].sort((a, b) => b.time - a.time).slice(0, 300);

  const logHtml = allLogs.map(l => `
	<div class="kv" style="align-items:flex-start;">
	  <input type="checkbox" class="log-check" data-tbl="${l._tbl}" data-id="${esc(l.id || '')}" data-time="${l.time}" onchange="updateLogSelCount()" style="margin-top:6px;flex-shrink:0;width:16px;height:16px;cursor:pointer;">
	  <div class="k">
		<div class="n">${esc(l.type)} ${esc(l.action)}</div>
		<div class="s">${esc(l.operator || l.nickname || '系统')} · ${l.detail ? esc(l.detail) : ''} · ${new Date(l.time).toLocaleString('zh-CN')}</div>
	  </div>
	</div>
  `).join('');

  return `
	<div class="mt" style="font-size:16px">${icon('document-bullet-list')} 全部日志</div>
	<div style="text-align:center;font-size:12px;color:var(--ink-soft);margin:-4px 0 12px;">显示最近 ${allLogs.length} 条</div>
	<div style="display:flex;gap:8px;margin-bottom:12px;">
	  <button class="btn btn-ghost btn-sm" style="flex:1;" onclick="deleteOldLogs()">${icon('delete')} 清除 30 天前</button>
	  <button class="btn btn-red btn-sm" style="flex:1;" onclick="deleteAllLogs()">${icon('warning-fill')} 清空全部</button>
	</div>
	<div class="card" style="margin-top:14px;padding:8px 16px 8px 20px;">
	  ${allLogs.length ? logHtml : emptyBox('document-bullet-list', '暂无日志')}
	</div>
	${allLogs.length ? `<button class="btn btn-red btn-block" id="delSelBtn" style="margin-top:12px;" onclick="deleteSelectedLogs()" disabled>删除选中（0）</button>` : ''}
  `;
}

function updateLogSelCount(){
  const checks = document.querySelectorAll('.log-check:checked');
  const btn = document.getElementById('delSelBtn');
  if (btn) { btn.textContent = `删除选中（${checks.length}）`; btn.disabled = checks.length === 0; }
}

async function deleteOldLogs(){
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const oldVisits = DB.logs.filter(l => l.time < cutoff && l.id);
  const oldOps = DB.oplogs.filter(l => l.time < cutoff && l.id);
  const total = oldVisits.length + oldOps.length;
  if (total === 0) { toast('没有需要清除的日志', 'info'); return; }
  confirmAction('清除 30 天前的日志', `将删除 <b>${total}</b> 条 30 天前的日志，操作不可恢复。`, '确认清除', true, async () => {
	if (!busyStart()) return;
	try {
	  const cloudVisits = oldVisits.filter(l => !String(l.id).startsWith('local-'));
	  const cloudOps = oldOps.filter(l => !String(l.id).startsWith('local-'));
	  for (const l of cloudVisits) { await apiDelete('logs', l.id); }
	  for (const l of cloudOps) { await apiDelete('oplogs', l.id); }
	  DB.logs = DB.logs.filter(l => l.time >= cutoff);
	  DB.oplogs = DB.oplogs.filter(l => l.time >= cutoff);
	  toast(`已清除 ${total} 条日志`, 'success');
	  render();
	} catch (e) { toast('清除失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

async function deleteAllLogs(){
  const total = DB.logs.length + DB.oplogs.length;
  if (total === 0) { toast('没有日志可删除', 'info'); return; }
  confirmAction('清空全部日志', `将删除 <b>${total}</b> 条日志，操作不可恢复。`, '确认清空', true, async () => {
	if (!busyStart()) return;
	try {
	  for (const l of DB.logs) { if (l.id && !String(l.id).startsWith('local-')) await apiDelete('logs', l.id); }
	  for (const l of DB.oplogs) { if (l.id && !String(l.id).startsWith('local-')) await apiDelete('oplogs', l.id); }
	  DB.logs = [];
	  DB.oplogs = [];
	  toast('已清空全部日志', 'success');
	  render();
	} catch (e) { toast('清空失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

async function deleteSelectedLogs(){
  const checks = Array.from(document.querySelectorAll('.log-check:checked'));
  if (!checks.length) return;
  const logsIds = checks.filter(c => c.dataset.tbl === 'logs' && c.dataset.id).map(c => c.dataset.id);
  const opsIds = checks.filter(c => c.dataset.tbl === 'oplogs' && c.dataset.id).map(c => c.dataset.id);
  const totalDel = logsIds.length + opsIds.length;
  confirmAction('删除选中日志', `将删除 <b>${totalDel}</b> 条日志，操作不可恢复。`, '确认删除', true, async () => {
	if (!busyStart()) return;
	try {
	  for (const id of logsIds) { if (!String(id).startsWith('local-')) await apiDelete('logs', id); }
	  for (const id of opsIds) { if (!String(id).startsWith('local-')) await apiDelete('oplogs', id); }
	  DB.logs = DB.logs.filter(l => !logsIds.includes(l.id));
	  DB.oplogs = DB.oplogs.filter(l => !opsIds.includes(l.id));
	  toast(`已删除 ${totalDel} 条日志`, 'success');
	  render();
	} catch (e) { toast('删除失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}
