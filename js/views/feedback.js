/* 班费公示平台 · 我要反馈 */
function vwFeedback() {
  if (!isLoggedIn()) {
	return `
	  <div class="mt" style="font-size:16px">${icon('chat')} 我要反馈</div>
	  <div class="card" style="margin-top:14px;text-align:center;">
		<div style="font-size:36px;line-height:1;margin-bottom:10px;color:var(--orange);">${icon('lock-closed')}</div>
		<div style="font-size:14px;color:var(--ink-soft);line-height:1.8;margin-bottom:18px;">反馈需要登录后才能提交<br>请先登录你的账号</div>
		<button class="btn btn-primary btn-block" onclick="openLogin()">立即登录</button>
		<button class="btn btn-ghost btn-block" style="margin-top:10px;" onclick="back()">返回</button>
	  </div>
	`;
  }
  let formHtml = `<div class="mt" style="font-size:16px">${icon('chat')} 我要反馈</div><div class="card" style="margin-top:14px">`;
  formHtml += `<div style="font-size:14px;color:var(--ink-soft);margin-bottom:12px;">${icon('person')} ${esc(state.user.name)} (${esc(state.user.role)})</div>`;
  formHtml += `
	<div class="form-line"><label>反馈内容</label>
	  <textarea class="field" id="fb_content" rows="4" placeholder="请描述你的问题或建议（不超过200字）" maxlength="200" oninput="const c=document.getElementById('fb_count'); if(c)c.textContent=this.value.length"></textarea>
	  <div class="char-count" style="text-align:right;font-size:12px;color:var(--ink-soft);margin-top:4px;"><span id="fb_count">0</span>/200</div>
	</div>
	<div class="form-line">
	  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
		<input type="checkbox" id="fb_anon"> 匿名提交
	  </label>
	</div>
	<div style="display:flex;gap:10px;margin-top:6px">
	  <button class="btn btn-ghost btn-block" onclick="back()">取消</button>
	  <button class="btn btn-primary btn-block" onclick="submitFeedback()">提交反馈</button>
	</div>
	</div>
	<div style="font-size:13px;color:var(--ink-soft);text-align:center;margin-top:8px;">你的反馈会在管理员审核后公开显示</div>
  `;
  return formHtml;
}

async function submitFeedback() {
  if (!isLoggedIn()) { toast('请先登录', 'warn'); return; }
  const content = document.getElementById('fb_content').value.trim();
  if (!content) { toast('请填写反馈内容', 'warn'); return; }
  if (content.length > 200) { toast('反馈内容不能超过200字', 'warn'); return; }
  const isAnon = document.getElementById('fb_anon') && document.getElementById('fb_anon').checked;
  const submitter_name = isAnon ? '匿名' : state.user.name;
  const feedback = {
	id: uid(), content, submitter_name,
	submitter_role: isAnon ? '匿名' : state.user.role,
	submitter_id: state.user.studentId,
	status: 'pending', admin_reply: '',
	created_at: Date.now(), updated_at: Date.now()
  };
  if (!busyStart()) return;
  try {
	await apiPost('feedbacks', feedback);
	DB.feedbacks.push(feedback);
	toast('反馈已提交，感谢你的建议！', 'success');
	back();
  } catch (e) { toast('提交失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}
