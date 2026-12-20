/* 班费公示平台 · 新增 / 修改记录与发票上传 */
function newRecord() {
  state.editingId = null;
  state._invUrl = null;
  state._invDataUrl = null;
  state._invLoading = false;
  state._editFrom = state.view === 'records' ? 'records' : 'main';
  go('edit');
}
function editRecord(id) {
  state.editingId = id;
  const sem = curSem();
  const r = sem ? recordsOf(sem.id).find(x => x.id === id) : null;
  state._invUrl = r ? (r.invoice || null) : null;
  state._invDataUrl = null;
  state._invLoading = false;
  state._editFrom = state.view === 'records' ? 'records' : 'main';
  go('edit');
}

function invoiceFieldHTML() {
  if (state._invLoading) {
	return `<div class="inv-loading">${LOADER_GRID_HTML}<span>正在压缩图片…</span></div>`;
  }
  const current = state._invDataUrl || state._invUrl;
  if (current) {
	const isNew = !!state._invDataUrl;
	return `
	  <div class="inv-preview">
		<img src="${esc(safeImgSrc(current))}" alt="发票预览">
		<button type="button" class="inv-remove" onclick="clearInvoiceField()" title="移除">×</button>
	  </div>
	  <div class="inv-meta">${isNew ? icon('attach') + ' 新发票已就绪，保存后生效' : '当前已有发票（点 × 可移除）'}</div>
	`;
  }
  return `
	<div class="inv-drop" onclick="document.getElementById('f_invoice').click()">
	  <div class="inv-ico">${icon('attach')}</div>
	  <div style="font-size:13px;font-weight:500;margin-top:4px;">点击上传发票 / 收据</div>
	  <div class="inv-tip">可选 · 支持 JPG / PNG · 原图不超过 5MB</div>
	</div>
  `;
}
function renderInvoiceField() {
  const box = document.getElementById('invPreview');
  if (box) box.innerHTML = invoiceFieldHTML();
}
async function onInvoiceSelect(input) {
  const f = input && input.files && input.files[0];
  if (!f) return;
  if (!f.type || !f.type.startsWith('image/')) { toast('请选择图片文件', 'warn'); input.value = ''; return; }
  if (f.size > INVOICE_MAX_SIZE) { toast(`原图不能超过 ${(INVOICE_MAX_SIZE / 1024 / 1024).toFixed(0)}MB`, 'warn'); input.value = ''; return; }
  state._invLoading = true;
  renderInvoiceField();
  try {
	const dataUrl = await compressImage(f);
	state._invDataUrl = dataUrl;
  } catch (e) { toast('图片处理失败: ' + e.message, 'error'); input.value = ''; }
  finally { state._invLoading = false; renderInvoiceField(); }
}
function clearInvoiceField() {
  state._invDataUrl = null;
  state._invUrl = null;
  state._invLoading = false;
  const inp = document.getElementById('f_invoice');
  if (inp) inp.value = '';
  renderInvoiceField();
}

function vwEdit() {
  if (!canManageFlow()) { toast('当前身份无权限操作', 'warn'); go('main', false); return ''; }
  const editing = !!state.editingId;
  const sem = curSem();
  const r = editing && sem ? recordsOf(sem.id).find(x => x.id === state.editingId) : null;
  const today = new Date().toISOString().slice(0, 10);
  return `
  <div class="mt" style="font-size:16px">${editing ? '修改记录' : '新增记录'}</div>
  <div class="card" style="margin-top:14px">
	<div class="form-line"><label>交易日期</label><input class="field" id="f_date" type="date" value="${r ? r.date : today}"></div>
	<div class="form-line"><label>收支类型</label>
	<div class="radio-row">
	  <label><input type="radio" name="tp" value="income" ${r ? (r.type === 'income' ? 'checked' : '') : 'checked'}> 收入</label>
	  <label><input type="radio" name="tp" value="expense" ${r ? (r.type === 'expense' ? 'checked' : '') : ''}> 支出</label>
	</div></div>
	<div class="form-line"><label>用途或事由（必填）</label>
	  <input class="field" id="f_purpose" maxlength="200" value="${r ? esc(r.purpose) : ''}" placeholder="如：班级活动物料">
	  <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">不超过 200 个字符</div>
	</div>
	<div class="form-line"><label>金额（正数）</label>
	  <input class="field" id="f_amount" type="number" min="0.01" max="999.99" step="0.01" value="${r ? r.amount : ''}" placeholder="0.00">
	  <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">单笔不超过 ¥999.99</div>
	</div>
	<div class="form-line"><label>经手人</label><input class="field" id="f_handler" value="${r ? esc(r.handler) : ''}" placeholder="填写经手人"></div>
	<div class="form-line">
	  <label>发票 / 收据（可选）</label>
	  <input type="file" id="f_invoice" accept="image/*" onchange="onInvoiceSelect(this)" style="display:none">
	  <div id="invPreview">${invoiceFieldHTML()}</div>
	</div>
	<div style="display:flex;gap:10px;margin-top:6px">
	<button class="btn btn-ghost btn-block" onclick="back()">取消</button>
	<button class="btn btn-primary btn-block" id="saveRecordBtn" onclick="saveRecord()">保存</button>
	</div>
  </div>`;
}

async function saveRecord() {
  const purpose = document.getElementById('f_purpose').value.trim();
  const amount = parseFloat(document.getElementById('f_amount').value);
  const handler = document.getElementById('f_handler').value.trim();
  const date = document.getElementById('f_date').value;
  const type = document.querySelector('input[name=tp]:checked').value;

  if (!date) { toast('请选择交易日期', 'warn'); return; }
  if (!purpose) { toast('请填写用途或事由', 'warn'); return; }
  if (purpose.length > 200) { toast('用途描述不能超过200个字符', 'warn'); return; }
  if (isNaN(amount) || amount <= 0) { toast('请填写正确的金额', 'warn'); return; }
  if (amount > 999.99) { toast('单笔金额不能超过999.99元', 'warn'); return; }

  const sem = curSem();
  if (!sem) { toast('没有可用的学期，请先添加学期', 'warn'); return; }
  const semester_id = sem.id;

  if (!busyStart()) return;
  const btn = document.getElementById('saveRecordBtn');
  try {
	await runWithLoader(btn, LOADER_BARS_HTML + '<span>保存中…</span>', async () => {
	  const finalInvoice = state._invDataUrl || state._invUrl || null;
	  if (state.editingId) {
		const old = DB.records.find(r => r.id === state.editingId);
		if (!old) throw new Error('记录不存在');
		const updated = { ...old, date, type, purpose, amount, handler, invoice: finalInvoice, updated_at: Date.now() };
		await apiPatch('records', state.editingId, updated);
		const idx = DB.records.findIndex(r => r.id === state.editingId);
		if (idx >= 0) DB.records[idx] = updated;
		await addOpLog('修改记录', `修改了记录 "${old.purpose}" 金额 ¥${fmtMoney(old.amount)} → ¥${fmtMoney(amount)}`);
	  } else {
		const newRec = {
		  id: uid(), semester_id, date, type, purpose, amount, handler,
		  invoice: finalInvoice, pending_delete: false,
		  created_at: Date.now(), updated_at: Date.now()
		};
		await apiPost('records', newRec);
		DB.records.push(newRec);
		await addOpLog('添加记录', `添加记录 "${purpose}" 金额 ¥${fmtMoney(amount)}${finalInvoice ? '（含发票）' : ''}`);
	  }
	});
	state.editingId = null;
	state._invDataUrl = null;
	state._invUrl = null;
	state._invLoading = false;
	toast('已保存', 'success');
	go(state._editFrom === 'records' ? 'records' : 'main', false);
  } catch (e) { toast('保存失败: ' + e.message, 'error'); console.error(e); }
  finally { busyEnd(); }
}

function applyDelete(id) {
  if (!canManageFlow()) { toast('当前身份无权限操作', 'warn'); return; }
  state.applyingId = id;
  const sem = curSem();
  const r = sem ? recordsOf(sem.id).find(x => x.id === id) : null;
  if (!r) { toast('该记录已不存在', 'warn'); return; }
  openModal('申请删除记录', `
  <p style="font-size:13px;color:var(--ink-soft)">记录：${esc(r.purpose)} · ${r.type === 'income' ? '+' : '-'}¥${fmtMoney(r.amount)}</p>
  <div class="form-line"><label>删除原因</label><textarea class="field" id="appReason" placeholder="请填写删除原因"></textarea></div>
  <div style="display:flex;gap:10px"><button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button><button class="btn btn-red btn-block" onclick="submitApply()">提交申请</button></div>
  `);
}
async function submitApply() {
  const reason = document.getElementById('appReason').value.trim();
  if (!reason) { toast('请填写删除原因', 'warn'); return; }
  const sem = curSem();
  const r = sem ? recordsOf(sem.id).find(x => x.id === state.applyingId) : null;
  if (!r) return;
  if (!busyStart()) return;
  try {
	const app = {
	  id: uid(), record_id: r.id, record: r,
	  applicant_student_id: state.user.studentId, applicant_name: state.user.name,
	  reason, status: 'pending', reply: '', time: Date.now()
	};
	await apiPost('applications', app);
	DB.applications.push(app);
	const idx = DB.records.findIndex(x => x.id === r.id);
	if (idx >= 0) { DB.records[idx].pending_delete = true; await apiPatch('records', r.id, { pending_delete: true }); }
	await addOpLog('申请删除', `申请删除记录 "${r.purpose}" 金额 ¥${fmtMoney(r.amount)}，原因：${reason}`);
	closeModal();
	toast('已提交，等待总管理员审批', 'success');
	go('main', false);
  } catch (e) { toast('提交失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}

function adminDelete(id, e) {
  if (e) e.stopPropagation();
  if (!isAdmin()) { toast('当前身份无权限操作', 'warn'); return; }
  confirmAction('删除记录', '确定<b>直接删除</b>该记录？删除后不可恢复。', '直接删除', true, async () => {
	if (!busyStart()) return;
	try {
	  const r = DB.records.find(x => x.id === id);
	  await apiDelete('records', id);
	  DB.records = DB.records.filter(x => x.id !== id);
	  if (r) addOpLog('直接删除', `直接删除了记录 "${r.purpose}" 金额 ¥${fmtMoney(r.amount)}`);
	  toast('记录已删除', 'success');
	  render();
	} catch (err) { toast('删除失败: ' + err.message, 'error'); }
	finally { busyEnd(); }
  });
}
