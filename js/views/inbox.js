/* 班费公示平台 · 信箱、审批与反馈管理 */
function vwInbox() {
  if (!state.user) return emptyBox('lock-closed', '请先登录');
  let activeTab = state.inboxTab || 'applications';
  if (isAdmin()) {
	const tabs = [
	  { id: 'applications', label: `${icon('clipboard-task-list')} 申请审批 (${DB.applications.filter(a => a.status === 'pending').length})` },
	  { id: 'feedbacks', label: `${icon('chat')} 反馈管理 (${DB.feedbacks.filter(f => f.status === 'pending').length})` }
	];
	let content = activeTab === 'applications' ? renderApplications() : renderAdminFeedbacks();
	return `<div class="mt" style="font-size:16px">${icon('mail-inbox')} 审批中心</div>
	  <div class="tab-bar">${tabs.map(t => `<span class="tab ${t.id === activeTab ? 'active' : ''}" onclick="switchInboxTab('${t.id}')">${t.label}</span>`).join('')}</div>
	  ${content}`;
  } else {
	const tabs = [
	  { id: 'applications', label: `${icon('clipboard-task-list')} 我的申请 (${DB.applications.filter(a => a.applicant_student_id === state.user.studentId && a.status === 'pending').length})` },
	  { id: 'myfeedbacks', label: `${icon('chat')} 我的反馈 (${DB.feedbacks.filter(f => f.submitter_id === state.user.studentId && f.status === 'pending').length})` }
	];
	let content = activeTab === 'applications' ? renderMyApplications() : renderMyFeedbacks();
	return `<div class="mt" style="font-size:16px">${icon('mail-inbox')} 我的信箱</div>
	  <div class="tab-bar">${tabs.map(t => `<span class="tab ${t.id === activeTab ? 'active' : ''}" onclick="switchInboxTab('${t.id}')">${t.label}</span>`).join('')}</div>
	  ${content}`;
  }
}
function switchInboxTab(tab) { state.inboxTab = tab; render(); }

function renderApplications() {
  const apps = DB.applications.slice().sort((a, b) => b.time - a.time);
  if (!apps.length) return emptyBox('mail', '暂无申请');
  return apps.map(a => {
	const r = a.record || { purpose: '记录已变动', amount: 0, type: 'expense' };
	let statusHtml = '';
	if (a.status === 'pending') statusHtml = `<span class="st pending">${icon('clock-fill')} 待审</span>`;
	else if (a.status === 'approved') statusHtml = `<span class="stamp-mini">已批准</span>`;
	else if (a.status === 'rejected') statusHtml = `<span class="stamp-mini">已拒绝</span>`;
	let ops = '';
	if (a.status === 'pending') {
	  ops = `<div class="ops" style="margin-top:8px;display:flex;gap:8px;">
			<button class="btn btn-primary btn-xs" onclick="approveApp('${a.id}')">${icon('checkmark-circle-fill')} 批准</button>
			<button class="btn btn-red btn-xs" onclick="rejectApp('${a.id}')">${icon('dismiss-circle-fill')} 拒绝</button>
	  </div>`;
	}
	if (a.status === 'rejected') {
	  ops = `<div class="ops" style="margin-top:8px;"><button class="btn btn-primary btn-xs" onclick="approveApp('${a.id}')">改为批准</button></div>`;
	}
	return `<div class="appr">
	<div class="top"><span>${esc(r.purpose)} · ${r.type === 'income' ? '+' : '-'}¥${fmtMoney(r.amount)}</span>${statusHtml}</div>
	<div class="reason">申请人：${esc(a.applicant_name)}　原因：${esc(a.reason)}</div>
	${a.reply ? `<div class="reply">管理员回复：${esc(a.reply)}</div>` : ''}
	${ops}
	</div>`;
  }).join('');
}

function renderMyApplications() {
  const apps = DB.applications.filter(a => a.applicant_student_id === state.user.studentId).sort((a, b) => b.time - a.time);
  if (!apps.length) return emptyBox('mail', '暂无申请');
  return apps.map(a => {
	const r = a.record || { purpose: '记录已变动', amount: 0, type: 'expense' };
	let statusHtml = '';
	if (a.status === 'pending') statusHtml = `<span class="st pending">${icon('clock-fill')} 待审</span>`;
	else if (a.status === 'approved') statusHtml = `<span class="stamp-mini">已批准</span>`;
	else if (a.status === 'rejected') statusHtml = `<span class="stamp-mini">已拒绝</span>`;
	let ops = '';
	if (a.status === 'pending') {
	  ops = `<div class="ops" style="margin-top:8px;"><button class="btn btn-ghost btn-xs" onclick="withdrawApp('${a.id}')">撤回申请</button></div>`;
	}
	return `<div class="appr">
	<div class="top"><span>${esc(r.purpose)} · ${r.type === 'income' ? '+' : '-'}¥${fmtMoney(r.amount)}</span>${statusHtml}</div>
	<div class="reason">原因：${esc(a.reason)}</div>
	${a.reply ? `<div class="reply">管理员回复：${esc(a.reply)}</div>` : ''}
	${ops}
	</div>`;
  }).join('');
}

async function withdrawApp(id) {
  if (!state.user) return;
  const a = DB.applications.find(x => x.id === id);
  if (!a) { toast('申请不存在', 'warn'); return; }
  if (a.applicant_student_id !== state.user.studentId) { toast('无权限', 'warn'); return; }
  if (a.status !== 'pending') { toast('该申请已被处理，无法撤回', 'warn'); return; }
  confirmAction('撤回删除申请', `确定撤回对「<b>${esc(a.record ? a.record.purpose : '该记录')}</b>」的删除申请吗？撤回后该记录将恢复正常显示。`, '确认撤回', false, async () => {
	if (!busyStart()) return;
	try {
	  await apiDelete('applications', id);
	  DB.applications = DB.applications.filter(x => x.id !== id);
	  const rec = DB.records.find(x => x.id === a.record_id);
	  if (rec) {
		rec.pending_delete = false;
		try { await apiPatch('records', a.record_id, { pending_delete: false }); } catch(e){ }
	  }
	  await addOpLog('撤回申请', `撤回了对记录 "${a.record ? a.record.purpose : a.record_id}" 的删除申请`);
	  toast('已撤回', 'success');
	  render();
	} catch (e) { toast('撤回失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

function renderAdminFeedbacks() {
  const fbs = DB.feedbacks.slice().sort((a, b) => b.created_at - a.created_at);
  if (!fbs.length) return emptyBox('chat', '暂无反馈');
  return fbs.map(f => {
	const statusMap = { pending: icon('clock-fill') + ' 待处理', read: icon('checkmark-circle-fill') + ' 已读', public: icon('megaphone-fill') + ' 已公开' };
	let ops = '';
	if (f.status === 'pending' || f.status === 'read') {
	  ops += `<button class="btn btn-primary btn-xs" onclick="markFeedbackRead('${f.id}')">确认已读</button>`;
	}
	if (f.status !== 'public') {
	  ops += `<button class="btn btn-blue btn-xs" onclick="openFeedbackReply('${f.id}')">公开回复</button>`;
	}
	ops += `<button class="btn btn-red btn-xs" onclick="deleteFeedback('${f.id}')">${icon('delete')} 删除</button>`;
	const idLine = f.submitter_id ? `学号 ${esc(f.submitter_id)}` : '访客';
	return `<div class="appr">
	<div class="top"><span><strong>${esc(f.submitter_name)}</strong> · ${esc(f.submitter_role || '访客')} · <span style="color:var(--ink-faint);font-size:11.5px;">${idLine}</span></span><span class="st ${f.status}">${statusMap[f.status] || f.status}</span></div>
	<div class="reason" style="margin-top:4px;">${esc(f.content)}</div>
	<div style="font-size:12px;color:var(--ink-soft);margin-bottom:6px;">${new Date(f.created_at).toLocaleString('zh-CN')}</div>
	${f.admin_reply ? `<div class="reply">${icon('chat')} 管理员回复：${esc(f.admin_reply)}</div>` : ''}
	${ops ? `<div class="ops">${ops}</div>` : ''}
	</div>`;
  }).join('');
}

async function markFeedbackRead(id) {
  const f = DB.feedbacks.find(x => x.id === id);
  if (!f) return;
  try {
	await apiPatch('feedbacks', id, { status: 'read', updated_at: Date.now() });
	f.status = 'read';
	f.updated_at = Date.now();
	render();
  } catch (e) { toast('操作失败: ' + e.message, 'error'); }
}

function openFeedbackReply(id) {
  openModal('公开回复', `
	<div class="form-line"><label>回复内容（访客端可见）</label>
	  <textarea class="field" id="fb_reply" rows="3" placeholder="请输入回复内容" maxlength="200"></textarea>
	  <div style="font-size:12px;color:var(--ink-soft);margin-top:4px;">不超过200字</div>
	</div>
	<div style="display:flex;gap:10px"><button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button>
	<button class="btn btn-primary btn-block" onclick="submitFeedbackReply('${id}')">确认公开回复</button></div>
  `);
}

async function submitFeedbackReply(id) {
  const reply = document.getElementById('fb_reply').value.trim();
  if (!reply) { toast('请填写回复内容', 'warn'); return; }
  const f = DB.feedbacks.find(x => x.id === id);
  if (!f) return;
  if (!busyStart()) return;
  try {
	await apiPatch('feedbacks', id, { status: 'public', admin_reply: reply, updated_at: Date.now() });
	f.status = 'public'; f.admin_reply = reply; f.updated_at = Date.now();
	closeModal();
	render();
	toast('已公开回复', 'success');
  } catch (e) { toast('操作失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}

async function deleteFeedback(id) {
  if (!isAdmin()) { toast('无权限', 'warn'); return; }
  confirmAction('删除反馈', '确定删除这条反馈吗？删除后不可恢复。', '删除', true, async () => {
	if (!busyStart()) return;
	try {
	  await apiDelete('feedbacks', id);
	  DB.feedbacks = DB.feedbacks.filter(f => f.id !== id);
	  render();
	  toast('反馈已删除', 'success');
	} catch (e) { toast('删除失败: ' + e.message, 'error'); }
	finally { busyEnd(); }
  });
}

function renderMyFeedbacks() {
  const fbs = DB.feedbacks.filter(f => f.submitter_id === state.user.studentId).sort((a, b) => b.created_at - a.created_at);
  if (!fbs.length) return emptyBox('chat', '暂无反馈，点击主页「我要反馈」提交');
  const statusMap = { pending: icon('clock-fill') + ' 待处理', read: icon('checkmark-circle-fill') + ' 已读', public: icon('megaphone-fill') + ' 已公开回复' };
  return fbs.map(f => `
	<div class="appr">
	  <div class="top"><span>我的反馈</span><span class="st ${f.status}">${statusMap[f.status] || f.status}</span></div>
	  <div class="reason">${esc(f.content)}</div>
	  <div style="font-size:12px;color:var(--ink-soft);">${new Date(f.created_at).toLocaleString('zh-CN')}</div>
	  ${f.admin_reply ? `<div class="reply">${icon('chat')} 管理员回复：${esc(f.admin_reply)}</div>` : ''}
	</div>
  `).join('');
}

async function approveApp(id) {
  if (!isAdmin()) { toast('无权限', 'warn'); return; }
  const a = DB.applications.find(x => x.id === id);
  if (!a) return;
  if (!busyStart()) return;
  try {
	await apiPatch('applications', id, { status: 'approved' });
	a.status = 'approved';
	await apiDelete('records', a.record_id);
	DB.records = DB.records.filter(x => x.id !== a.record_id);
	const rec = a.record;
	await addOpLog('批准删除', rec ? `批准删除记录 "${rec.purpose}" 金额 ¥${fmtMoney(rec.amount)}` : '批准删除了一条记录');
	toast('已批准并删除该记录', 'success');
	render();
  } catch (e) { toast('操作失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}

function rejectApp(id) {
  if (!isAdmin()) { toast('无权限', 'warn'); return; }
  openModal('拒绝申请', `
  <div class="form-line"><label>拒绝理由</label><textarea class="field" id="rejReply" rows="3" placeholder="如：理由不充分"></textarea></div>
  <div style="display:flex;gap:10px"><button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button><button class="btn btn-red btn-block" onclick="doReject('${id}')">确认拒绝</button></div>
  `);
}

async function doReject(id) {
  const reply = document.getElementById('rejReply').value.trim() || '未说明原因';
  const a = DB.applications.find(x => x.id === id);
  if (!a) return;
  if (!busyStart()) return;
  try {
	await apiPatch('applications', id, { status: 'rejected', reply });
	a.status = 'rejected'; a.reply = reply;
	const idx = DB.records.findIndex(x => x.id === a.record_id);
	if (idx >= 0) { DB.records[idx].pending_delete = false; await apiPatch('records', a.record_id, { pending_delete: false }); }
	await addOpLog('拒绝删除', `拒绝了 "${a.applicant_name}" 的删除申请，理由：${reply}`);
	closeModal();
	render();
	toast('已拒绝该申请', 'info');
  } catch (e) { toast('操作失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}
