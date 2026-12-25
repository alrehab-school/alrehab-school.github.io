#!/usr/bin/env node
// Builds a static HTML page per news item under news/<id>.html with Open Graph /
// Twitter tags, so a shared link shows the article's image and details.
// Data source: the site's Supabase record (public anon key, read only).
// Base64 images stored in the data are written out as real files under news/img/.

import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const SB = 'https://sqxhttkblxkwvxckniev.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNxeGh0dGtibHhrd3Z4Y2tuaWV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MzQ3MDcsImV4cCI6MjExMTMxMDcwN30.mdCY56cK6M_eD9OGzvT7lCJOQj5jFrTyVR5M92DnBUw';
const DKEY = 'rehab_site_v2';
const SITE = 'https://alrehab-school.github.io';
const SITE_NAME = 'مدرسة الرحاب الثانوية المشتركة ببرشوم';
const ROOT = path.resolve(process.cwd());
const OUT = path.join(ROOT, 'news');
const IMGDIR = path.join(OUT, 'img');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plain = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

async function loadData() {
  if (process.env.NEWS_DATA_FILE) {
    const raw = JSON.parse(await readFile(process.env.NEWS_DATA_FILE, 'utf8'));
    return raw[0] ? raw[0].value : raw.value;
  }
  const r = await fetch(`${SB}/rest/v1/app_data?key=eq.${DKEY}&select=value`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  const j = await r.json();
  if (!j[0] || !j[0].value) throw new Error('no data row');
  return j[0].value;
}

function header(active) {
  return `<header class="top"><div class="wrap nav"><a class="brand" href="../index.html"><img src="../crest.jpg" alt="شعار المدرسة"><div><b>مدرسة الرحاب الثانوية</b><small>المشتركة ببرشوم</small></div></a>
<nav class="links"><a href="../index.html#about">عن المدرسة</a><a href="../index.html#admission">التقديم</a><a href="../index.html#schedules">الجداول</a><a href="../index.html#quality">الجودة</a><a href="../index.html#students">شؤون الطلاب</a><a href="../results.html">نتيجة الطالب</a><a href="../activities.html">الأنشطة</a><a href="../teachers.html">هيئة التدريس</a><a href="../index.html#news" class="${active === 'n' ? 'on' : ''}">الأخبار</a><a href="../announcements.html">الإعلانات</a><a href="../index.html#contact">تواصل معنا</a></nav>
<button class="menu" aria-label="القائمة" onclick="document.getElementById('dr').classList.toggle('open')">☰</button></div></header>
<div class="drawer" id="dr"><a href="../index.html#about">عن المدرسة</a><a href="../index.html#admission">التقديم</a><a href="../index.html#schedules">الجداول</a><a href="../index.html#quality">الجودة</a><a href="../index.html#students">شؤون الطلاب</a><a href="../results.html">نتيجة الطالب</a><a href="../activities.html">الأنشطة</a><a href="../teachers.html">هيئة التدريس</a><a href="../index.html#news">الأخبار</a><a href="../announcements.html">الإعلانات</a><a href="../index.html#contact">تواصل معنا</a></div>`;
}

function footer(D) {
  const fb = esc((D.contact && D.contact.fb) || 'https://www.facebook.com/alrehab2014');
  return `<footer><div class="wrap"><div class="fg"><div><div class="fb-brand"><img src="../crest.jpg" alt=""><div><b class="disp" style="font-size:21px">مدرسة الرحاب الثانوية المشتركة</b><small style="color:var(--gold2)">ببرشوم · تربية · تعليم · تميز</small></div></div><p style="margin-top:12px">مديرية التربية والتعليم بالقليوبية، إدارة قها التعليمية.</p></div>
<div><h4>روابط</h4><a href="../index.html#about">عن المدرسة</a><a href="../index.html#admission">التقديم</a><a href="../index.html#schedules">الجداول</a><a href="../index.html#quality">الجودة</a><a href="../index.html#students">شؤون الطلاب</a><a href="../results.html">نتيجة الطالب</a></div>
<div><h4>المزيد</h4><a href="../activities.html">الأنشطة والإنجازات</a><a href="../announcements.html">الإعلانات</a><a href="../teachers.html">هيئة التدريس</a><a href="../index.html#news">الأخبار</a></div>
<div><h4>تواصل</h4><a href="${fb}" target="_blank" rel="noopener">صفحة فيسبوك</a><a href="../index.html#contact">العنوان والهاتف</a></div></div>
<div class="copy">© 2026 مدرسة الرحاب الثانوية المشتركة ببرشوم · تصميم وتنفيذ: مركز MB للخدمات الإلكترونية</div></div></footer>`;
}

async function saveImage(id, idx, dataUrl) {
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i.exec(dataUrl);
  if (!m) return null;
  const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  const name = `${id}-${idx}.${ext}`;
  await mkdir(IMGDIR, { recursive: true });
  await writeFile(path.join(IMGDIR, name), Buffer.from(m[2], 'base64'));
  return `news/img/${name}`;
}

function abs(p) {
  if (!p) return null;
  if (/^https?:\/\//i.test(p)) return p;
  return SITE + '/' + String(p).replace(/^\.?\//, '');
}

async function build() {
  const D = await loadData();
  const news = Array.isArray(D.news) ? D.news : [];
  await mkdir(OUT, { recursive: true });
  const made = [];
  for (const n of news) {
    const id = String(n.id || '').trim();
    if (!id) continue;
    const rawImgs = (Array.isArray(n.imgs) && n.imgs.length ? n.imgs : (n.img ? [n.img] : [])).filter(Boolean);
    const imgs = [];
    for (let i = 0; i < rawImgs.length; i++) {
      let src = rawImgs[i];
      if (/^data:image\//i.test(src)) {
        const saved = await saveImage(id, i + 1, src);
        if (saved) src = saved;
        else continue;
      }
      imgs.push(src);
    }
    const title = plain(n.title) || 'خبر من مدرسة الرحاب';
    const date = plain(n.date);
    const body = String(n.body || '');
    let desc = plain(body);
    if (desc.length > 190) { desc = desc.slice(0, 190).replace(/\s+\S*$/, '') + '…'; }
    const url = `${SITE}/news/${encodeURIComponent(id)}.html`;
    const ogImg = abs(imgs[0]) || `${SITE}/crest.jpg`;
    const paras = body.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean)
      .map((s) => `<p>${esc(s).replace(/\n/g, '<br>')}</p>`).join('\n');
    const figs = imgs.map((src, i) => `<figure><img src="${esc('../' + String(src).replace(/^\.?\//, ''))}" alt="${esc(title)}${imgs.length > 1 ? ' - صورة ' + (i + 1) : ''}"></figure>`).join('\n');

    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | ${esc(SITE_NAME)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta property="og:image:alt" content="${esc(title)}">
${date ? `<meta property="article:published_time" content="${esc(date)}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" href="../crest.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=El+Messiri:wght@500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../style.css?v=20261225b"></head><body>
${header('n')}
<div class="pg"><div class="wrap"><span class="eyebrow">أخبار المدرسة</span><h1 style="margin-top:14px;font-size:clamp(24px,4.4vw,42px);line-height:1.65">${esc(title)}</h1><p>${esc(date)}${date ? ' · ' : ''}${esc(SITE_NAME)}</p></div></div>
<section><div class="wrap"><div class="art">
${figs ? `<div class="art-imgs${imgs.length > 1 ? ' two' : ''}">${figs}</div>` : ''}
<div class="art-b">${paras}</div>
<div class="art-sh"><a class="btn gold" href="../index.html#news">كل أخبار المدرسة</a><a class="btn navy" href="../news.html?id=${encodeURIComponent(id)}">نسخة تفاعلية من الخبر</a></div>
</div></div></section>
${footer(D)}
</body></html>`;
    await writeFile(path.join(OUT, `${id}.html`), html, 'utf8');
    made.push({ id, url, img: ogImg });
  }
  // drop pages for items that no longer exist
  const keep = new Set(made.map((m) => `${m.id}.html`));
  try {
    const { readdir, unlink } = await import('node:fs/promises');
    for (const f of await readdir(OUT)) {
      if (f.endsWith('.html') && !keep.has(f)) { await unlink(path.join(OUT, f)); console.log('removed stale', f); }
    }
  } catch (e) { /* news dir missing is fine */ }
  console.log(`built ${made.length} page(s)`);
  for (const m of made) console.log(' ', m.id, m.url, m.img);
}

build().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
