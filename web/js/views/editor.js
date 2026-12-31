// A small offline code and text editor: colours, line numbers, live Markdown, safe saving.
import { btn, copyText, ext, fileUrl, h, iconBtn, saveAs } from '../dom.js';
import { may, me, post, Trouble } from '../api.js';
import { ask, openFull, oops, toast } from '../ui.js';
import { feel } from '../feel.js';

const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const WORDS = 'abstract and as async await break case catch class const continue def default delete del do elif else enum except export extends false finally for from func function global goto if implements import in include instanceof int interface is lambda let new nil none not null or package pass private protected public raise return self static struct super switch this throw true try type typeof undefined use var void while with yield string bool boolean char float double select where insert update create table echo fi then done end'.split(' ');
const HASH = new Set('py rb sh yml yaml toml r ps1 ini cfg env gitignore'.split(' '));
export function paint(code, kind) {
  if (code.length > 200000 || ['txt', 'log', 'csv', ''].includes(kind)) return esc(code);
  const comment = ['html', 'htm', 'xml', 'md', 'vue', 'svelte'].includes(kind) ? '<!--[\\s\\S]*?(?:-->|$)' : HASH.has(kind) ? '#[^\\n]*' : kind === 'sql' || kind === 'lua' ? '--[^\\n]*' : kind === 'bat' ? '(?:^|\\n)\\s*(?:rem|::)[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)';
  const re = new RegExp(`(${comment})|("""[\\s\\S]*?(?:"""|$)|"(?:\\\\.|[^"\\\\\\n])*"?|'(?:\\\\.|[^'\\\\\\n])*'?|\`(?:\\\\.|[^\`\\\\])*\`?)|\\b(\\d[\\w.]*)\\b|(<\\/?[a-zA-Z][\\w-]*|#[0-9a-fA-F]{3,8}\\b|[A-Za-z_]\\w*)`, 'gi');
  let out = '', at = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(at, m.index)); at = m.index + m[0].length;
    const c = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : WORDS.includes(m[4].toLowerCase()) || m[4][0] === '<' ? 'k' : m[4][0] === '#' ? 'n' : '';
    out += c ? `<span class="${c}">${esc(m[0])}</span>` : esc(m[0]);
  }
  return out + esc(code.slice(at));
}
// Markdown to safe HTML: everything is escaped first, and only http(s), mail and local links survive.
export function markdown(src, base = '') {
  const keep = [], hold = s => `\u0001${keep.push(s) - 1}\u0001`;
  const href = u => { u = u.trim(); return /^(https?:|mailto:|#)/i.test(u) ? u : /^[a-z][a-z\d+.-]*:/i.test(u) || u.startsWith('//') ? '#' : fileUrl([base, u].filter(Boolean).join('/')).replace(/%25/g, '%'); };
  const inline = t => esc(t.replace(/`([^`]+)`/g, (_, c) => hold(`<code>${esc(c)}</code>`)).replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_, a, u) => hold(`<img alt="${esc(a)}" src="${esc(href(u))}" loading="lazy">`)).replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_, a, u) => hold(`<a href="${esc(href(u))}" target="_blank" rel="noopener noreferrer">${esc(a)}</a>`)))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|\W)[*_]([^*_\s][^*_]*)[*_](?=\W|$)/g, '$1<em>$2</em>').replace(/~~(.+?)~~/g, '<del>$1</del>');
  const lines = src.replace(/\r/g, '').split('\n'), out = []; let i = 0;
  const isBlock = l => /^(#{1,6} |```|\s*([-*+]|\d+[.)]) |>|\s*$|(-{3,}|\*{3,})$|\|)/.test(l);
  while (i < lines.length) {
    const l = lines[i]; let m;
    if ((m = l.match(/^```(\w*)/))) { const b = []; while (++i < lines.length && !lines[i].startsWith('```')) b.push(lines[i]); i++; out.push(`<pre><code>${paint(b.join('\n'), m[1])}</code></pre>`); }
    else if ((m = l.match(/^(#{1,6}) +(.*?)#*$/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; }
    else if (/^(-{3,}|\*{3,})$/.test(l)) { out.push('<hr>'); i++; }
    else if (l.startsWith('>')) { const b = []; while (i < lines.length && lines[i].startsWith('>')) b.push(lines[i++].slice(1).trim()); out.push(`<blockquote>${inline(b.join(' '))}</blockquote>`); }
    else if (/^\s*([-*+]|\d+[.)]) /.test(l)) { const tag = /^\s*\d/.test(l) ? 'ol' : 'ul', b = []; while (i < lines.length && /^\s*([-*+]|\d+[.)]) /.test(lines[i])) b.push(`<li>${inline(lines[i++].replace(/^\s*([-*+]|\d+[.)]) /, '')).replace(/^\[( |x)\] /i, (_, x) => (x === ' ' ? '☐ ' : '☑ '))}</li>`); out.push(`<${tag}>${b.join('')}</${tag}>`); }
    else if (l.startsWith('|') && /^\|?[\s:|-]+$/.test(lines[i + 1] || 'x')) { const row = (r, t) => `<tr>${r.replace(/^\||\|\s*$/g, '').split('|').map(c => `<${t}>${inline(c.trim())}</${t}>`).join('')}</tr>`; let b = row(l, 'th'); i += 2; while (i < lines.length && lines[i].startsWith('|')) b += row(lines[i++], 'td'); out.push(`<table>${b}</table>`); }
    else if (!l.trim()) i++;
    else { const b = [lines[i++]]; while (i < lines.length && !isBlock(lines[i])) b.push(lines[i++]); out.push(`<p>${inline(b.join(' '))}</p>`); }
  }
  return out.join('\n').replace(/\u0001(\d+)\u0001/g, (_, n) => keep[n]);
}

export async function edit(item, { onSaved } = {}) {
  let res, text;
  try { res = await fetch(fileUrl(item.path), { cache: 'no-store', headers: { 'X-Sajilo-Name': encodeURIComponent(me.name) } }); if (!res.ok) throw new Trouble((await res.json()).error, res.status); text = await res.text(); } catch (e) { return oops(e); }
  const crlf = text.includes('\r\n'); text = text.replace(/\r\n/g, '\n');
  let saved = text, mtime = item.mtime, layer;
  const kind = ext(item.name), can = may('edit'), md = kind === 'md';
  const gutter = h('div', { class: 'gutter', 'aria-hidden': 'true' }), pre = h('pre', { 'aria-hidden': 'true' });
  const area = h('textarea', { spellcheck: false, autocapitalize: 'off', autocomplete: 'off', wrap: 'off', 'aria-label': `Text of ${item.name}`, readOnly: !can });
  area.value = text;
  const code = h('div', { class: 'code' }, gutter, h('div', { class: 'paper' }, pre, area)), mdv = md && h('div', { class: 'md-view' }, h('article', { class: 'prose' }));
  const desk = h('div', { class: 'desk' }, code, mdv), status = h('small');
  let frame;
  const draw = () => { frame = 0; pre.innerHTML = paint(area.value, kind) + '\n'; const n = area.value.split('\n').length; if (gutter.dataset.n !== String(n)) { gutter.dataset.n = n; gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); } if (md) mdv.firstChild.innerHTML = markdown(area.value, item.path.split('/').slice(0, -1).join('/')); status.textContent = !can ? 'You can read this, but not change it' : area.value === saved ? 'Saved' : 'Not saved yet'; };
  const later = () => { frame ||= requestAnimationFrame(draw); };
  const write = async (force) => {
    const value = area.value;
    try {
      const r = await post('/api/save_json', { filename: item.path, raw: true, content: crlf ? value.replace(/\n/g, '\r\n') : value, mtime: force ? undefined : mtime });
      mtime = r.mtime; saved = value; draw(); feel('clip', 'clip'); onSaved?.(); return true;
    } catch (e) {
      if (e.status === 409 && await ask({ title: 'Someone else changed this file', text: 'Saving now replaces their version with yours.', yes: 'Replace it', no: 'Not yet', danger: true })) return write(true);
      if (e.status !== 409) oops(e); return false;
    }
  };
  const leave = async () => {
    if (area.value === saved) return layer.close();
    const go = await ask({ title: 'Save your changes?', text: `${item.name} has changes that aren't saved.`, yes: 'Save', no: 'Keep editing' });
    if (go && await write()) layer.close();
  };
  area.addEventListener('input', later);
  area.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (can) write(); }
    if (e.key === 'Tab' && !e.shiftKey && can && !e.ctrlKey) { e.preventDefault(); area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end'); later(); }
    if (e.key === 'Escape') { e.stopPropagation(); leave(); }
  });
  const box = h('div', { class: 'editor' }, h('header', {}, h('div', {}, h('b', {}, item.name), status),
    md && iconBtn('Read or write', 'files', () => desk.classList.toggle('split')), ['html', 'htm', 'svg'].includes(kind) && iconBtn('Open the page', 'open', () => open(fileUrl(item.path), '_blank', 'noopener')),
    iconBtn('Copy everything', 'copy', async () => toast(await copyText(area.value) ? 'Copied' : 'Your browser blocked copying')), iconBtn('Download', 'download', () => saveAs(fileUrl(item.path, true), item.name)),
    can && btn('Save', 'check', () => write(), 'main', { 'data-key': 'Ctrl S' }), iconBtn('Close', 'x', leave)), desk);
  if (md) desk.classList.add('split');
  layer = openFull(box, item.name, null, false);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); leave(); } });
  draw(); area.focus({ preventScroll: true }); area.setSelectionRange(0, 0); code.scrollTop = 0;
}
