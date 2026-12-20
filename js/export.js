/* 班费公示平台 · HTML / Markdown / PDF 导出 */
function openExportDialog() {
  if (!isLoggedIn()) { toast('请先登录后再导出', 'warn'); return; }
  openModal('导出数据', `
	<div class="export-options">
	  <button class="export-opt" onclick="exportRecords('html'); closeModal();">
		<div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></div>
		<div class="name">下载 HTML</div>
	  </button>
	  <button class="export-opt" onclick="exportRecords('md'); closeModal();">
		<div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg></div>
		<div class="name">下载 Markdown</div>
	  </button>
	  <button class="export-opt" onclick="exportRecords('pdf'); closeModal();">
		<div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg></div>
		<div class="name">下载 PDF</div>
	  </button>
	</div>
  `, 'm-export');
}

function groupRecordsByMonth(recs) {
  const map = {};
  recs.forEach(r => {
	const m = (r.date || '').slice(0, 7) || '未知';
	if (!map[m]) map[m] = [];
	map[m].push(r);
  });
  return Object.keys(map).sort((a, b) => b.localeCompare(a)).map(m => ({ month: m, records: map[m] }));
}
function fmtMonthLabel(m) {
  if (m === '未知') return '未知月份';
  const y = m.slice(0, 4), mo = Number(m.slice(5));
  return `${y}年${mo}月`;
}

function exIcon(name){
  return '<svg class="ex-ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}
function exportRecords(format) {
  const sem = curSem();
  if (!sem) { toast('没有学期数据', 'warn'); return; }
  const recs = getFilteredRecords().slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!recs.length) { toast('当前没有可导出的记录', 'warn'); return; }

  const semStats = stats(sem.id);
  const className = DB.settings.class_name;
  const exportTime = new Date().toLocaleString('zh-CN');
  const dateStr = new Date().toISOString().slice(0, 10);
  const groups = groupRecordsByMonth(recs);
  const shouldGroup = groups.length > 1;

  if (format === 'html') {
	const rows = recs.map(r => `
	  <tr>
		<td>${r.date || ''}</td>
		<td>${esc(r.purpose)}</td>
		<td><span style="color:${r.type === 'income' ? '#5E8F71' : '#B5694A'};">${r.type === 'income' ? '收入' : '支出'}</span></td>
		<td style="text-align:right;font-weight:600;color:${r.type === 'income' ? '#5E8F71' : '#B5694A'};font-variant-numeric:tabular-nums;">${r.type === 'income' ? '+' : '-'}¥${fmtMoney(r.amount)}</td>
		<td>${esc(r.handler)}</td>
	  </tr>
	`).join('');
	const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(className)} · ${esc(sem.name)} 流水</title><style>
	  body{font-family:-apple-system,"PingFang SC",sans-serif;background:#faf8f3;padding:30px 20px;max-width:900px;margin:0 auto;color:#2b2a27;}
	  h1{font-size:22px;color:#F0B23E;margin:0 0 4px;}
	  .sub{color:#938d80;font-size:14px;margin-bottom:20px;border-bottom:1px solid #eae3d6;padding-bottom:12px;}
	  .total-box{background:#fff;border-radius:12px;padding:16px 20px;margin:16px 0;border:1px solid #eae3d6;display:flex;justify-content:space-around;text-align:center;}
	  .total-box .label{font-size:12px;color:#938d80;}
	  .total-box .value{font-size:20px;font-weight:700;}
	  .total-box .balance .value{color:#F0B23E;}
	  .total-box .income .value{color:#5E8F71;}
	  .total-box .expense .value{color:#B5694A;}
	  table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.05);}
	  th{background:#f5f1e9;font-weight:600;font-size:13px;padding:10px 12px;text-align:left;}
	  td{padding:10px 12px;border-bottom:1px solid #f0ebe2;font-size:13px;}
	  .footer{text-align:center;color:#c9c2b4;font-size:12px;margin-top:30px;border-top:1px solid #eae3d6;padding-top:16px;}
	  .ex-ic{display:inline-block;vertical-align:-0.16em;width:1.05em;height:1.05em;margin-right:4px;fill:currentColor}
	</style></head><body>
	  <h1>${exIcon('book-open')} ${esc(className)} · ${esc(sem.name)}</h1>
	  <div class="sub">${exIcon('calendar')} 导出时间：${exportTime} · 共 ${recs.length} 条记录</div>
	  <div class="total-box">
		<div class="balance"><div class="label">当前余额</div><div class="value">¥${fmtMoney(semStats.balance)}</div></div>
		<div class="income"><div class="label">总收入</div><div class="value">¥${fmtMoney(semStats.income)}</div></div>
		<div class="expense"><div class="label">总支出</div><div class="value">¥${fmtMoney(semStats.expense)}</div></div>
	  </div>
	  <table><thead><tr><th>日期</th><th>用途</th><th>类型</th><th style="text-align:right;">金额</th><th>经手人</th></tr></thead>
	  <tbody>${rows}</tbody></table>
	  <div class="footer">由班费公示平台导出 · 数据来源于云端</div>
	</body></html>`;
	downloadFile(html, `班费流水_${sem.name}_${dateStr}.html`, 'text/html');
	toast('HTML 已导出', 'success');
	return;
  }

  if (format === 'md') {
	const recCount = recs.length;
	const dates = recs.map(r => r.date).filter(Boolean).sort();
	const minDate = dates[0] || '';
	const maxDate = dates[dates.length - 1] || '';
	const maxIncomeRec = recs.filter(r => r.type === 'income').reduce((m, r) => Number(r.amount) > Number(m ? m.amount : 0) ? r : m, null);
	const maxExpenseRec = recs.filter(r => r.type === 'expense').reduce((m, r) => Number(r.amount) > Number(m ? m.amount : 0) ? r : m, null);

	let md = `# ${className} · ${sem.name} 班费流水\n\n`;
	md += `> 导出时间：${exportTime}\n`;
	md += `> 共 ${recCount} 条记录 · 时间范围 ${minDate || '—'} 至 ${maxDate || '—'}\n\n`;
	md += `## 概览\n\n`;
	md += `| 项目 | 金额 |\n| --- | ---: |\n`;
	md += `| 当前余额 | ¥${fmtMoney(semStats.balance)} |\n`;
	md += `| 总收入 | ¥${fmtMoney(semStats.income)} |\n`;
	md += `| 总支出 | ¥${fmtMoney(semStats.expense)} |\n`;
	if (maxIncomeRec) md += `| 最大单笔收入 | ¥${fmtMoney(maxIncomeRec.amount)}（${mdEscape(truncate(maxIncomeRec.purpose, 20))}） |\n`;
	if (maxExpenseRec) md += `| 最大单笔支出 | ¥${fmtMoney(maxExpenseRec.amount)}（${mdEscape(truncate(maxExpenseRec.purpose, 20))}） |\n`;
	md += `\n`;

	const writeTable = (list) => {
	  let t = `| 日期 | 用途 | 类型 | 金额 | 经手人 |\n`;
	  t += `| --- | --- | --- | ---: | --- |\n`;
	  list.forEach(r => {
		const sign = r.type === 'income' ? '+' : '-';
		t += `| ${r.date || ''} | ${mdEscape(truncate(r.purpose, 40))} | ${r.type === 'income' ? '收入' : '支出'} | ${sign}¥${fmtMoney(r.amount)} | ${mdEscape(r.handler || '')} |\n`;
	  });
	  return t;
	};

	if (shouldGroup) {
	  groups.forEach(g => {
		md += `## ${fmtMonthLabel(g.month)}\n\n`;
		md += writeTable(g.records);
		md += `\n`;
	  });
	} else {
	  md += `## 流水明细\n\n`;
	  md += writeTable(recs);
	  md += `\n`;
	}
	md += `---\n\n*本文档由班费公示平台 ${APP_VERSION} 生成*\n`;
	downloadFile(md, `班费流水_${sem.name}_${dateStr}.md`, 'text/markdown');
	toast('Markdown 已导出', 'success');
	return;
  }

  if (format === 'pdf') {
	const renderTable = (list) => {
	  const rows = list.map(r => `
		<tr>
		  <td>${r.date || ''}</td>
		  <td>${esc(r.purpose)}</td>
		  <td>${r.type === 'income' ? '收入' : '支出'}</td>
		  <td class="amt-cell" style="color:${r.type === 'income' ? '#5E8F71' : '#B5694A'};">${r.type === 'income' ? '+' : '-'}¥${fmtMoney(r.amount)}</td>
		  <td>${esc(r.handler)}</td>
		</tr>
	  `).join('');
	  return `<table>
		<thead><tr><th style="width:12%;">日期</th><th style="width:38%;">用途</th><th style="width:10%;">类型</th><th style="width:20%;" class="amt-head">金额</th><th style="width:20%;">经手人</th></tr></thead>
		<tbody>${rows}</tbody>
	  </table>`;
	};

	let bodyHtml = '';
	if (shouldGroup) {
	  groups.forEach(g => {
		bodyHtml += `<section class="month-section">
		  <h3 class="month-title">${exIcon('calendar')} ${fmtMonthLabel(g.month)}</h3>
		  ${renderTable(g.records)}
		</section>`;
	  });
	} else {
	  bodyHtml = renderTable(recs);
	}

	const htmlContent = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(className)} · ${esc(sem.name)} 流水</title>
	  <style>
		*{margin:0;padding:0;box-sizing:border-box}
		@page{ margin: 15mm 12mm; }
		body{font-family:-apple-system,"PingFang SC",sans-serif;color:#2b2a27;font-size:13px;line-height:1.6;}
		.cover{border-bottom:2px solid #F0B23E;padding-bottom:16px;margin-bottom:20px;}
		.cover h1{font-size:24px;color:#C1633E;margin-bottom:4px;font-weight:700;}
		.cover .sem-name{font-size:15px;color:#5C7C93;margin-bottom:8px;font-weight:500;}
		.cover .meta{font-size:12px;color:#938d80;}
		.stats-row{display:flex;gap:12px;margin-bottom:24px;page-break-inside:avoid;}
		.stats-row .sc{flex:1;background:#FBF6EF;border:1px solid #EAE3D6;border-radius:10px;padding:14px 12px;text-align:center;}
		.stats-row .sc .label{font-size:11.5px;color:#938d80;margin-bottom:4px;letter-spacing:.02em;}
		.stats-row .sc .value{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.01em;}
		.stats-row .sc.balance .value{color:#F0B23E;}
		.stats-row .sc.income .value{color:#5E8F71;}
		.stats-row .sc.expense .value{color:#B5694A;}
		.month-section{margin-bottom:22px;}
		.month-title{font-size:14px;font-weight:700;color:#8A6A22;margin-bottom:8px;padding-left:8px;border-left:3px solid #F0B23E;page-break-after:avoid;}
		table{width:100%;border-collapse:collapse;font-size:12px;page-break-inside:auto;}
		thead{display:table-header-group;}
		tr{page-break-inside:avoid;}
		th{background:#3d3934;color:#fff;padding:9px 10px;text-align:left;font-weight:600;font-size:12px;border:1px solid #2b2a27;}
		th.amt-head{text-align:right;}
		td{padding:8px 10px;border:1px solid #e0d8c8;font-size:12px;vertical-align:top;word-break:break-word;}
		td.amt-cell{text-align:right;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;}
		tr:nth-child(even) td{background:#FAF8F3;}
		.footer{text-align:center;color:#c9c2b4;font-size:11px;margin-top:24px;padding-top:12px;border-top:1px solid #eae3d6;}
		.ex-ic{display:inline-block;vertical-align:-0.16em;width:1.05em;height:1.05em;margin-right:4px;fill:currentColor}
		@media print{ body{font-size:12px;} .stats-row{page-break-inside:avoid;} .month-section{page-break-inside:auto;} }
	  </style></head><body>
	  <div class="cover">
		<h1>${exIcon('book-open')} ${esc(className)}</h1>
		<div class="sem-name">${esc(sem.name)} 班费流水明细</div>
		<div class="meta">导出时间：${exportTime}　·　共 ${recs.length} 条记录</div>
	  </div>
	  <div class="stats-row">
		<div class="sc balance"><div class="label">当前余额</div><div class="value">¥${fmtMoney(semStats.balance)}</div></div>
		<div class="sc income"><div class="label">总收入</div><div class="value">¥${fmtMoney(semStats.income)}</div></div>
		<div class="sc expense"><div class="label">总支出</div><div class="value">¥${fmtMoney(semStats.expense)}</div></div>
	  </div>
	  ${bodyHtml}
	  <div class="footer">由班费公示平台导出 · 数据来源于云端 · ${APP_VERSION}</div>
	  </body></html>`;

	const iframe = document.createElement('iframe');
	iframe.style.cssText = 'position:fixed;left:-9999px;top:0;width:0;height:0;border:0;visibility:hidden;';
	iframe.setAttribute('aria-hidden', 'true');
	document.body.appendChild(iframe);

	let printed = false;
	const doPrint = () => {
	  if (printed) return;
	  printed = true;
	  try {
		iframe.contentWindow.focus();
		iframe.contentWindow.print();
		toast('已打开打印窗口，请选择"另存为 PDF"', 'info', 3500);
	  } catch (err) {
		try {
		  const w = window.open('', '_blank');
		  if (w) {
			w.document.open(); w.document.write(htmlContent); w.document.close();
			setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 300);
			toast('已在新窗口打开，请选择"另存为 PDF"', 'info', 3500);
		  } else { toast('请允许弹出窗口，然后重试', 'warn'); }
		} catch (e2) { toast('导出失败：' + e2.message, 'error'); }
	  }
	  setTimeout(() => { if (iframe.parentNode) iframe.remove(); }, 1500);
	};

	iframe.onload = () => setTimeout(doPrint, 80);
	try {
	  const doc = iframe.contentWindow.document;
	  doc.open(); doc.write(htmlContent); doc.close();
	} catch (e) { console.warn('iframe 写入失败:', e); }
	setTimeout(doPrint, 900);
	return;
  }
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
