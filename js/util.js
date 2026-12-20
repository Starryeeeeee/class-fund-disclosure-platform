/* 班费公示平台 · 通用工具：弹窗、Toast、加载态、图片压缩等 */
const LOADER_BARS_HTML = '<span class="btn-loader" aria-hidden="true"></span>';
const LOADER_GRID_HTML = '<span class="loader-grid md" style="--sq-color:var(--blue)"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span>';

async function runWithLoader(btn, loadingHTML, task, minMs = LOADER_MIN_MS) {
  const origHTML = btn ? btn.innerHTML : '';
  const t0 = Date.now();
  if (btn) { btn.disabled = true; btn.innerHTML = loadingHTML; }
  try {
	const result = await task();
	const elapsed = Date.now() - t0;
	if (elapsed < minMs) { await new Promise(r => setTimeout(r, minMs - elapsed)); }
	return result;
  } catch (e) {
	if (btn) { btn.disabled = false; btn.innerHTML = origHTML; }
	throw e;
  }
}

function compressImage(file, maxDim = INVOICE_MAX_DIM, quality = INVOICE_QUALITY) {
  return new Promise((resolve, reject) => {
		if (!file || !file.type || !file.type.startsWith('image/')) return reject(new Error('仅支持图片文件'));
		const reader = new FileReader();
		reader.onerror = () => reject(new Error('读取文件失败'));
		reader.onload = () => {
		  const img = new Image();
		  img.onerror = () => reject(new Error('图片解码失败'));
		  img.onload = () => {
				let w = img.naturalWidth || img.width;
				let h = img.naturalHeight || img.height;
				if (!w || !h) return reject(new Error('图片尺寸异常'));
				if (w > maxDim || h > maxDim) {
				  const ratio = Math.min(maxDim / w, maxDim / h);
				  w = Math.max(1, Math.round(w * ratio));
				  h = Math.max(1, Math.round(h * ratio));
				}
				const canvas = document.createElement('canvas');
				canvas.width = w; canvas.height = h;
				const ctx = canvas.getContext('2d');
				ctx.fillStyle = '#ffffff';
				ctx.fillRect(0, 0, w, h);
				ctx.drawImage(img, 0, 0, w, h);
				try { resolve(canvas.toDataURL('image/jpeg', quality)); }
				catch (e) { reject(new Error('生成图片失败')); }
		  };
		  img.src = reader.result;
		};
		reader.readAsDataURL(file);
  });
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const safeImgSrc = s => (/^(https?:|data:image\/)/i.test(String(s || ''))) ? s : '';
const fmtMoney = n => { const num = Number(n || 0); const s = Math.abs(num).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return num < 0 ? '-' + s : s; };
const emptyBox = (ico, txt) => `<div class="empty"><span class="empty-ico">${icon(ico)}</span>${txt}</div>`;
const mdEscape = s => String(s || '').replace(/\n/g, ' ').replace(/([|*_\[\]`\\])/g, '\\$1');
const truncate = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; };

let _busy = false;
function busyStart() { if (_busy) return false; _busy = true; return true; }
function busyEnd() { _busy = false; }
const TOAST_ICONS = { success: 'checkmark-circle-fill', error: 'warning-fill', warn: 'lightbulb-fill', info: 'info-fill' };
function toast(msg, type = 'info', dur = 2400) {
  let wrap = document.getElementById('toastWrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toastWrap'; document.body.appendChild(wrap); }
  const el = document.createElement('div');
  el.className = 'toast t-' + type;
  el.innerHTML = `<span class="t-ico">${icon(TOAST_ICONS[type] || TOAST_ICONS.info)}</span><span>${esc(msg)}</span>`;
  wrap.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  setTimeout(() => { el.classList.remove('show'); el.classList.add('hide'); setTimeout(() => el.remove(), 320); }, dur);
}
function topbar(mode) {
  const bar = document.getElementById('topbar');
  if (!bar) return;
  if (mode === 'loading') { bar.className = 'loading'; }
  else if (mode === 'done') { bar.className = 'done'; setTimeout(() => { bar.className = ''; }, 420); }
  else { bar.className = ''; }
}
function confirmAction(title, msgHtml, okLabel, danger, onOk) {
  openModal(esc(title), `
	<p style="font-size:14px;color:var(--ink-soft);line-height:1.75;margin:0 0 18px;">${msgHtml}</p>
	<div style="display:flex;gap:10px">
	  <button class="btn btn-ghost btn-block" onclick="closeModal()">取消</button>
	  <button class="btn ${danger ? 'btn-red' : 'btn-primary'} btn-block" id="cfmOkBtn">${esc(okLabel)}</button>
	</div>
  `);
  const btn = document.getElementById('cfmOkBtn');
  if (btn) btn.onclick = () => { closeModal(); onOk(); };
}
function animateNums() {
  document.querySelectorAll('#content .stat .v[data-v]').forEach(el => {
	const target = parseFloat(el.dataset.v) || 0;
	if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
	  el.textContent = '¥' + fmtMoney(target); return;
	}
	const dur = 650, t0 = performance.now();
	const step = now => {
	  const p = Math.min((now - t0) / dur, 1);
	  const eased = 1 - Math.pow(1 - p, 3);
	  el.textContent = '¥' + fmtMoney(target * eased);
	  if (p < 1) requestAnimationFrame(step);
	};
	requestAnimationFrame(step);
  });
}
function openModal(title, body, variant) {
  const variantClass = variant ? (' ' + variant) : '';
  const el = document.getElementById('modalBody');
  el.className = 'modal' + variantClass;
  el.innerHTML = `
	<button class="modal-close" onclick="closeModal()">×</button>
	<div class="m-tab">${esc(title)}</div>
	<div class="m-strip"></div>
	<div class="m-body">${body}</div>
  `;
  openMask('modal');
}
function openMask(id) { document.getElementById(id).classList.add('show'); }
function closeModal() {
  document.getElementById('modal').classList.remove('show');
  document.getElementById('imgMask').classList.remove('show');
  closeToolFab();
}
