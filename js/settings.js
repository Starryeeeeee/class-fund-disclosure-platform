/* 班费公示平台 · 设置面板、个人信息与致谢弹窗 */
function openSettings(){
  closeToolFab();
  const primaryId = localStorage.getItem('theme_primary') || 'orange';
  const radius = localStorage.getItem('theme_radius') || 'md';
  const motion = localStorage.getItem('theme_motion') !== 'off';

  const themeSwatchesHtml = Object.keys(THEMES).map(id => {
	const t = THEMES[id];
	const isActive = id === primaryId;
	return `<button class="theme-swatch ${isActive ? 'active' : ''}" data-theme-id="${id}" onclick="selectTheme('${id}')" style="background:${t.main};" title="${esc(t.name)}"></button>`;
  }).join('');

  const personalSection = isLoggedIn() ? `
	<div class="settings-section">
	  <div class="settings-label">个人信息</div>
	  <button class="reset-btn neutral" onclick="openEditName()" style="margin-bottom:8px;">
		<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>
		修改昵称
	  </button>
	  <button class="reset-btn neutral" onclick="openChangePassword()">
		<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
		修改密码
	  </button>
	</div>
  ` : '';

  openModal('设置', `
	${personalSection}
	<div class="settings-section">
	  <div class="settings-label">主题色</div>
	  <div class="theme-swatches">${themeSwatchesHtml}</div>
	</div>
	<div class="settings-section">
	  <div class="settings-label">卡片圆角</div>
	  <div class="segmented" id="segRadius">
		<button data-r="sm" class="${radius === 'sm' ? 'active' : ''}" onclick="selectRadius('sm')">小</button>
		<button data-r="md" class="${radius === 'md' ? 'active' : ''}" onclick="selectRadius('md')">中</button>
		<button data-r="lg" class="${radius === 'lg' ? 'active' : ''}" onclick="selectRadius('lg')">大</button>
	  </div>
	</div>
	<div class="settings-section">
	  <div class="settings-label">动效</div>
	  <div class="segmented" id="segMotion">
		<button data-m="on"  class="${motion ? 'active' : ''}" onclick="selectMotion(true)">开启</button>
		<button data-m="off" class="${!motion ? 'active' : ''}" onclick="selectMotion(false)">关闭</button>
	  </div>
	</div>
	<div class="settings-section">
	  <div class="settings-label">数据</div>
	  <button class="reset-btn" onclick="resetSettings()">
		<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
		  <polyline points="1 4 1 10 7 10"/>
		  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
		</svg>
		重置本地设置
	  </button>
	</div>
	<div class="settings-section">
	  <div class="settings-label">关于</div>
	  <div class="settings-about">
		<div class="row"><span>版本</span><span>${APP_VERSION}</span></div>
		<div class="row"><span>更新</span><span>${APP_DATE}</span></div>
		<div class="row"><span>仓库</span><a href="https://github.com/starryeeeeee/class-fund-disclosure-platform" target="_blank">GitHub ${icon('arrow-up-right')}</a></div>
	  </div>
	</div>
  `);
}

function selectTheme(id){
  localStorage.setItem('theme_primary', id);
  applyPrimaryTheme(id);
  document.querySelectorAll('.theme-swatch').forEach(el => {
	if (el.dataset.themeId === id) el.classList.add('active');
	else el.classList.remove('active');
  });
}
function selectRadius(size){
  localStorage.setItem('theme_radius', size);
  applyRadius(size);
  const seg = document.getElementById('segRadius');
  if (seg) seg.querySelectorAll('button').forEach(b => { b.classList.toggle('active', b.dataset.r === size); });
}
function selectMotion(enabled){
  localStorage.setItem('theme_motion', enabled ? 'on' : 'off');
  applyMotion(enabled);
  const seg = document.getElementById('segMotion');
  if (seg) seg.querySelectorAll('button').forEach(b => { b.classList.toggle('active', (b.dataset.m === 'on') === enabled); });
}
function resetSettings(){
  confirmAction('重置本地设置', '将把主题色、圆角、动效恢复到默认值。此操作只影响本机，不影响云端数据。', '确认重置', true, () => {
	localStorage.removeItem('theme_primary');
	localStorage.removeItem('theme_radius');
	localStorage.removeItem('theme_motion');
	loadSettings();
	closeModal();
	setTimeout(openSettings, 150);
	toast('已重置为默认设置', 'success');
  });
}

function openEditName(){
  if (!isLoggedIn()) return;
  const curName = state.user.name || '';
  openModal('修改昵称', `
	<div class="form-line"><label>新的昵称</label>
	  <input class="field" id="newName" maxlength="20" value="${esc(curName)}" placeholder="如：小明">
	  <div style="font-size:12px;color:var(--ink-soft);margin-top:4px;">不超过20字</div>
	</div>
	<div style="display:flex;gap:10px;">
	  <button class="btn btn-ghost btn-block" onclick="closeModal();openSettings()">取消</button>
	  <button class="btn btn-primary btn-block" id="saveNameBtn" onclick="saveNewName()">保存</button>
	</div>
  `);
}
async function saveNewName(){
  const newName = document.getElementById('newName').value.trim();
  if (!newName) { toast('昵称不能为空', 'warn'); return; }
  if (newName.length > 20) { toast('昵称不超过20字', 'warn'); return; }
  if (newName === state.user.name) { toast('昵称未改变', 'info'); return; }
  const btn = document.getElementById('saveNameBtn');
  if (!busyStart()) return;
  try {
	await runWithLoader(btn, LOADER_BARS_HTML + '<span>保存中…</span>', async () => {
	  await apiPatch('accounts', state.user.studentId, { name: newName }, 'student_id');
	});
	state.user.name = newName;
	const acc = DB.accounts.find(a => a.student_id === state.user.studentId);
	if (acc) acc.name = newName;
	toast('昵称已更新', 'success');
	closeModal();
	render();
  } catch (e) { toast('更新失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}

function openChangePassword(){
  if (!isLoggedIn()) return;
  openModal('修改密码', `
	<div class="form-line"><label>新密码（至少6位）</label>
	  <input class="field" id="newPw" type="password" placeholder="请输入新密码" autocomplete="new-password">
	</div>
	<div class="form-line"><label>确认新密码</label>
	  <input class="field" id="newPw2" type="password" placeholder="再次输入新密码" autocomplete="new-password">
	</div>
	<div style="display:flex;gap:10px;">
	  <button class="btn btn-ghost btn-block" onclick="closeModal();openSettings()">取消</button>
	  <button class="btn btn-primary btn-block" id="savePwBtn" onclick="saveNewPassword()">保存</button>
	</div>
  `);
}
async function saveNewPassword(){
  const pw1 = document.getElementById('newPw').value;
  const pw2 = document.getElementById('newPw2').value;
  if (!pw1 || pw1.length < 6) { toast('密码至少6位', 'warn'); return; }
  if (pw1 !== pw2) { toast('两次密码不一致', 'warn'); return; }
  const btn = document.getElementById('savePwBtn');
  if (!busyStart()) return;
  try {
	await runWithLoader(btn, LOADER_BARS_HTML + '<span>保存中…</span>', async () => {
	  const { error } = await sb.auth.updateUser({ password: pw1 });
	  if (error) throw new Error(error.message);
	});
	toast('密码已更新', 'success');
	closeModal();
  } catch (e) { toast('更新失败: ' + e.message, 'error'); }
  finally { busyEnd(); }
}

function openAbout() {
  openModal('关于', `
	<div class="about-title">${esc(DB.settings.class_name)}</div>
	<div class="about-sub">班费公示平台</div>
	<div class="about-section">
	  <div class="about-row"><span class="lbl">版本</span><span class="val">${APP_VERSION}</span></div>
	  <div class="about-row"><span class="lbl">最近更新</span><span class="val">${APP_DATE}</span></div>
	  <div class="about-row"><span class="lbl">了解更多</span><span class="val"><a href="https://github.com/starryeeeeee/class-fund-disclosure-platform" target="_blank">点击跳转至 GitHub 仓库</a></span></div>
	</div>
	<div style="display:flex;gap:10px;margin-top:20px;">
	  <button class="btn btn-primary btn-block" onclick="closeModal()">我知道了</button>
	</div>
  `);
}

function openLicenses() {
  openModal('Licenses', `
	<div class="about-title">致谢与许可</div>
	<div class="about-sub">这个小站用到了一些开源项目、字体与服务，在此一并致谢。</div>
	<div class="lic-group">
	  <div class="lic-group-title">图标</div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/microsoft/fluentui-system-icons" target="_blank">Fluent UI System Icons</a><span class="lic-meta">MIT</span></div>
		<div class="lic-desc">界面与导出文档中的内联 SVG 图标（Regular / Filled）· Microsoft Corporation</div>
	  </div>
	</div>
	<div class="lic-group">
	  <div class="lic-group-title">字体</div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/lxgw/LxgwWenKai" target="_blank">霞鹜文楷屏幕版 LXGW WenKai Screen</a><span class="lic-meta">SIL OFL 1.1</span></div>
		<div class="lic-desc">正文 · 通过 lxgw-wenkai-screen-webfont v1.7.0 提供的 97 个 woff2 分片加载</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://rsms.me/inter/" target="_blank">Inter</a><span class="lic-meta">SIL OFL 1.1</span></div>
		<div class="lic-desc">登录卡片副标题与“OR”分隔符（Google Fonts）</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/adobe-fonts/source-serif" target="_blank">Source Serif 4</a><span class="lic-meta">SIL OFL 1.1</span></div>
		<div class="lic-desc">页面衬线标题（Google Fonts）</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name">阿里汉仪智能体 AliHYAiHei-Beta<span class="lic-meta">免费字体</span></div>
		<div class="lic-desc">导航、文件夹标签与弹窗标题 · 版权归汉仪字库与阿里巴巴所有；分片由 cn-font-split 生成</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/kelsuita/claude-serif" target="_blank">Claude Serif CJK</a><span class="lic-meta">第三方字体</span></div>
		<div class="lic-desc">启动页提示文字 · 西文字形版权归 Anthropic 所有，中文等新增字形依 SIL OFL 1.1；此处为按用字裁剪的小体积 WOFF</div>
	  </div>
	</div>
	<div class="lic-group">
	  <div class="lic-group-title">运行与托管</div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/supabase/supabase" target="_blank">Supabase</a><span class="lic-meta">Apache-2.0</span></div>
		<div class="lic-desc">云端数据库、账号认证与 REST API</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/supabase/supabase-js" target="_blank">@supabase/supabase-js</a><span class="lic-meta">MIT</span></div>
		<div class="lic-desc">前端客户端库（经 jsDelivr CDN 引入）</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name"><a href="https://github.com/KonghaYao/cn-font-split" target="_blank">cn-font-split</a><span class="lic-meta">Apache-2.0</span></div>
		<div class="lic-desc">字体切片工具（用于生成 AliHYAiHei-Beta 的 woff2 分片）</div>
	  </div>
	  <div class="lic-item">
		<div class="lic-name">GitHub Pages · Cloudflare Pages<span class="lic-meta">托管服务</span></div>
		<div class="lic-desc">静态页面部署与分发</div>
	  </div>
	</div>
	<div class="lic-foot">班费公示平台前端代码版权归 Starryeeeeee 所有。<br>以上项目的版权归各自作者所有，完整许可条款以对应仓库为准。</div>
  `);
}
