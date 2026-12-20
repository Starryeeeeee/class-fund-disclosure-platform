/* 班费公示平台 · 首页与公共渲染片段 */
function vwHome() {
  const isLoggedInUser = !!state.user;
  return `
  <div class="home-wrap">
	<div class="logo"><img src="logo.gif" alt="班级Logo" onerror="this.style.display='none'"></div>
	<div class="home-title">${esc(DB.settings.class_name)} 班费公示平台</div>
	<div class="home-desc">随时查看班费流向 ${icon('receipt')} 公开透明</div>
	<div class="login-form">
	  <p>
		<svg class="quote-icon" viewBox="0 0 24 24" fill="currentColor">
		  <path d="M9.6 4C5.4 6.1 3 9.6 3 14.2c0 3.2 2.1 5.8 5.1 5.8 2.6 0 4.5-2 4.5-4.5 0-2.4-1.8-4.3-4.2-4.3-.4 0-.9.1-1 .1.3-2.4 2.4-5.1 4.6-6.3L9.6 4zm10.4 0c-4.2 2.1-6.6 5.6-6.6 10.2 0 3.2 2.1 5.8 5.1 5.8 2.6 0 4.5-2 4.5-4.5 0-2.4-1.8-4.3-4.2-4.3-.4 0-.9.1-1 .1.3-2.4 2.4-5.1 4.6-6.3L20 4z"/>
		</svg>
		${isLoggedInUser ? `你好，${esc(state.user.name)}` : '欢迎回来'}<span>${isLoggedInUser ? '你已登录' : '请选择登录方式'}</span>
	  </p>
	  ${isLoggedInUser ? `
		<button class="lf-btn" type="button" onclick="go('main', false)">进入主页</button>
		<button class="lf-btn" type="button" onclick="logout()">退出登录</button>
	  ` : `
		<button class="lf-btn" type="button" onclick="openLogin()">管理员登录</button>
		<button class="lf-btn" type="button" onclick="openLogin()">班级成员登录</button>
		<div class="lf-sep"><div></div><span>OR</span><div></div></div>
		<button class="lf-btn" type="button" onclick="enterBrowse()">以访客身份访问</button>
	  `}
	</div>
  </div>
  <div class="foot">
	<div>如发现 bug 或安全问题欢迎指出，不胜感激</div>
	<div class="foot-meta">
	  <span>© 2026 Starryeeeeee</span>
	  <span>${APP_VERSION}</span>
	  <a onclick="openLicenses()">Licenses</a>
	  <a onclick="openAbout()">关于</a>
	</div>
  </div>`;
}

function noticeCard() {
  if (!DB.settings.notice) return '';
  return `
	<div class="sticky-notice-wrap">
	  <span class="tape"></span>
	  <div class="sticky-notice">
		<div class="ns-content">
		  <div class="ns-label">通知</div>
		  <div class="ns-text">${esc(DB.settings.notice).replace(/\n/g, '<br>')}</div>
		  ${state.noticeAck ? '' : `<div class="ns-ack"><button onclick="state.noticeAck=true;render()">我已知悉</button></div>`}
		</div>
	  </div>
	</div>
  `;
}

function statsHTML(semId) {
  const s = stats(semId);
  return `<div class="stats">
  <div class="stat balance"><div class="k">当前总余额</div><div class="v ${s.balance >= 0 ? 'is-pos' : 'is-neg'}" data-v="${s.balance}">¥${fmtMoney(s.balance)}</div></div>
  <div class="stat income"><div class="k">本学期总收入</div><div class="v" data-v="${s.income}">¥${fmtMoney(s.income)}</div></div>
  <div class="stat expense"><div class="k">本学期总支出</div><div class="v" data-v="${s.expense}">¥${fmtMoney(s.expense)}</div></div>
  </div><div class="history">历史总账（全部学期累计）：¥${fmtMoney(historyTotal())}</div>`;
}

function semSelect() {
  const opts = DB.semesters.map(s => `<option value="${s.id}" ${s.id === state.currentSemesterId ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  return `<div class="sem-switch"><label>当前学期</label><select class="sem" onchange="switchSem(this.value)">${opts}</select></div>`;
}

function flowHTML(r, idx) {
  const d = r.date ? r.date.slice(8) : '--', m = r.date ? r.date.slice(5, 7) : '--';
  const sign = r.type === 'income' ? '+' : '-';
  const invTag = r.invoice ? `<span class="tag inv">发票</span>` : '';
  const pend = r.pending_delete ? `<span class="tag pending">⏳ 待删除</span>` : '';
  let ops = '';
  if (!r.pending_delete && canManageFlow()) {
	ops += `<button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();editRecord('${r.id}')">改</button>`;
	if (isAdmin()) {
	  ops += `<button class="btn btn-red btn-xs" onclick="event.stopPropagation();adminDelete('${r.id}', event)">删</button>`;
	} else if (isKeeper()) {
	  ops += `<button class="btn btn-red btn-xs" onclick="event.stopPropagation();applyDelete('${r.id}')">删除</button>`;
	}
  }
  const tap = r.invoice ? `onclick="openImg('${r.id}')"` : (isVisitor() ? '' : `onclick="editRecord('${r.id}')"`);
  const delay = typeof idx === 'number' ? ` style="animation-delay:${Math.min(idx, 14) * 28}ms"` : '';
  return `<div class="flow" ${tap}${delay}>
  <div class="date"><span class="d">${d}</span><span style="font-size:9px;display:block;color:var(--ink-soft)">${m}月</span></div>
  <div class="body"><div class="purpose">${esc(r.purpose)}</div>
	<div class="meta">${invTag}${pend}经手：${esc(r.handler)}</div></div>
  <div class="amt ${r.type}">${sign}¥${fmtMoney(r.amount)}</div>
  ${ops ? `<div class="ops">${ops}</div>` : ''}
  </div>`;
}

function pencilDivider() {
  return `
	<div class="pencil-divider">
	  <svg class="arrows" viewBox="0 0 128 14" xmlns="http://www.w3.org/2000/svg">
		<path d="M 84 0 L 116 0 L 128 7 L 116 14 L 84 14 Z" fill="var(--pencil-4)"/>
		<path d="M 56 0 L 88 0 L 100 7 L 88 14 L 56 14 Z" fill="var(--pencil-3)"/>
		<path d="M 28 0 L 60 0 L 72 7 L 60 14 L 28 14 Z" fill="var(--pencil-2)"/>
		<path d="M 0 0 L 32 0 L 44 7 L 32 14 L 0 14 Z" fill="var(--pencil-1)"/>
	  </svg>
	  <div class="dash"></div>
	</div>
  `;
}

function renderPublicFeedbacks() {
  const publicFbs = DB.feedbacks.filter(f => f.status === 'public').sort((a, b) => b.created_at - a.created_at);
  if (!publicFbs.length) return '';
  const feedbackTab = isAdmin() ? 'feedbacks' : 'myfeedbacks';
  return `
	<div class="folder" style="margin-bottom:0;">
	  <div class="folder-tab">公开反馈</div>
	  <div class="folder-strip"></div>
	  <div class="folder-body">
		${publicFbs.map(f => `
		  <div class="feedback-item">
			<div class="header"><span>${esc(f.submitter_name)}</span><span style="font-size:12px;color:var(--ink-faint)">${new Date(f.created_at).toLocaleString('zh-CN')}</span></div>
			<div class="content">${esc(f.content)}</div>
			${f.admin_reply ? `<div class="reply">${icon('chat')} ${esc(f.admin_reply)}</div>` : ''}
		  </div>
		`).join('')}
		${isLoggedIn() ? `<div class="folder-foot" onclick="state.inboxTab = '${feedbackTab}'; go('inbox')">${icon('mail-inbox')} 查看我的反馈 ›</div>` : ''}
	  </div>
	</div>
  `;
}
