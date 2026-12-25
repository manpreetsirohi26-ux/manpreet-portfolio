'use strict';

const SITE_URL = 'https://manpreet-portfolio-six.vercel.app';

function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be configured for Vercel Functions.');
  return { url: url.replace(/\/+$/, ''), key };
}

async function getPublishedPosts(query) {
  const settings = config();
  const response = await fetch(settings.url + '/rest/v1/blog_posts?' + query, {
    headers: {
      apikey: settings.key,
      Authorization: 'Bearer ' + settings.key,
      Accept: 'application/json'
    }
  });
  if (!response.ok) throw new Error('Supabase blog query failed with status ' + response.status + '.');
  return response.json();
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, function (character) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
  });
}

function safeHref(value) {
  if (typeof value !== 'string') return '';
  if (/^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function inlineMarkdown(value) {
  let html = escapeHtml(value);
  html = html.replace(/!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)/g, function (_, alt, src) {
    return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt) + '" loading="lazy" decoding="async">';
  });
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (match, label, href) {
    const safe = safeHref(href);
    return safe ? '<a href="' + escapeHtml(safe) + '">' + label + '</a>' : label;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return html;
}

function renderMarkdown(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const output = [];
  let paragraph = [];
  let list = false;
  function flushParagraph() {
    if (paragraph.length) output.push('<p>' + paragraph.map(inlineMarkdown).join('<br>') + '</p>');
    paragraph = [];
  }
  function closeList() {
    if (list) output.push('</ul>');
    list = false;
  }
  lines.forEach(function (line) {
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1].length;
      output.push('<h' + level + '>' + inlineMarkdown(heading[2]) + '</h' + level + '>');
    } else if (bullet) {
      flushParagraph();
      if (!list) output.push('<ul>');
      list = true;
      output.push('<li>' + inlineMarkdown(bullet[1]) + '</li>');
    } else if (!line.trim()) {
      flushParagraph();
      closeList();
    } else {
      closeList();
      paragraph.push(line);
    }
  });
  flushParagraph();
  closeList();
  return output.join('\n');
}

function dateText(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
}

function readingTime(content) {
  const words = String(content || '').trim().match(/\S+/g) || [];
  return Math.max(1, Math.ceil(words.length / 200));
}

function faqSchema(faqs) {
  if (!Array.isArray(faqs) || !faqs.length) return '';
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(function (faq) {
      return {
        '@type': 'Question',
        name: faq.question || '',
        acceptedAnswer: { '@type': 'Answer', text: faq.answer || '' }
      };
    })
  }).replace(/</g, '\\u003c');
}

function renderArticle(post) {
  const canonical = SITE_URL + '/blog/' + encodeURIComponent(post.slug);
  const title = post.meta_title || post.title || 'Blog | Manpreet Sirohi';
  const description = post.meta_description || post.excerpt || '';
  const cover = safeHref(post.cover_url);
  const published = post.published_at || post.created_at;
  const updated = post.updated_at || post.created_at;
  const words = (String(post.content || '').trim().match(/\S+/g) || []).length;
  const articleJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    image: cover ? [cover] : undefined,
    datePublished: published,
    dateModified: updated,
    author: { '@type': 'Person', name: post.author_name || 'Manpreet Sirohi' },
    mainEntityOfPage: canonical,
    wordCount: words,
    inLanguage: post.language === 'Hindi' ? 'hi' : post.language === 'Hinglish' ? 'en-IN' : 'en'
  }).replace(/</g, '\\u003c');
  const robots = post.hide_from_google ? 'noindex, nofollow' : 'index, follow';
  const related = Array.isArray(post.internal_links) ? post.internal_links.filter(function (link) {
    return link && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(link.slug || '');
  }).slice(0, 3) : [];
  const faqs = Array.isArray(post.faqs) ? post.faqs : [];
  const faqHtml = faqs.length ? '<section class="faq"><h2>Frequently Asked Questions</h2>' + faqs.map(function (faq) {
    return '<h3>' + escapeHtml(faq.question) + '</h3><p>' + escapeHtml(faq.answer) + '</p>';
  }).join('') + '</section>' : '';
  const relatedHtml = related.length ? '<aside class="related"><h2>Related articles</h2><ul>' + related.map(function (link) {
    const href = '/blog/' + encodeURIComponent(link.slug);
    return '<li><a href="' + href + '">' + escapeHtml(link.title) + '</a></li>';
  }).join('') + '</ul></aside>' : '';
  const imageHtml = cover
    ? '<div class="cover-fallback" hidden>Cover image is unavailable.</div><img class="cover" src="' + escapeHtml(cover) +
      '" alt="' + escapeHtml(post.cover_alt || '') + '" onerror="this.hidden=true;this.previousElementSibling.hidden=false">'
    : '';
  const updatedHtml = updated && updated !== published ? '<span>Updated ' + escapeHtml(dateText(updated)) + '</span>' : '';
  const tagHtml = Array.isArray(post.tags) ? post.tags.map(function (tag) {
    return '<span class="tag">' + escapeHtml(tag) + '</span>';
  }).join('') : '';
  const faqStructuredData = faqSchema(faqs);
  return '<!doctype html><html lang="' + escapeHtml(post.language === 'Hindi' ? 'hi' : post.language === 'Hinglish' ? 'en-IN' : 'en') + '">' +
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escapeHtml(title) + '</title><meta name="description" content="' + escapeHtml(description) + '">' +
    '<meta name="robots" content="' + robots + '"><link rel="canonical" href="' + escapeHtml(canonical) + '">' +
    '<meta property="og:type" content="article"><meta property="og:title" content="' + escapeHtml(title) + '">' +
    '<meta property="og:description" content="' + escapeHtml(description) + '"><meta property="og:url" content="' + escapeHtml(canonical) + '">' +
    (cover ? '<meta property="og:image" content="' + escapeHtml(cover) + '"><meta property="og:image:alt" content="' + escapeHtml(post.cover_alt || '') + '">' : '') +
    '<meta name="twitter:card" content="' + (cover ? 'summary_large_image' : 'summary') + '">' +
    '<meta name="twitter:title" content="' + escapeHtml(title) + '"><meta name="twitter:description" content="' + escapeHtml(description) + '">' +
    (cover ? '<meta name="twitter:image" content="' + escapeHtml(cover) + '">' : '') +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&family=Inter:wght@300;400;500;700&display=swap">' +
    (articleJson ? '<script type="application/ld+json">' + articleJson + '</script>' : '') +
    (faqStructuredData ? '<script type="application/ld+json">' + faqStructuredData + '</script>' : '') +
    '<style>:root{color-scheme:dark;--bg:#07070d;--white:#f5f7ff;--muted:#a9adc4;--line:rgba(255,255,255,.1);--c2:#ff5c6a;--c1:#c0121b}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse 60% 45% at 80% -5%,rgba(192,18,27,.24),transparent 60%),var(--bg);color:var(--white);font:300 17px/1.8 Inter,system-ui,sans-serif}.wrap{max-width:820px;margin:auto;padding:56px 24px 80px}a{color:var(--c2)}.brand{font:600 16px Oswald,sans-serif;letter-spacing:.08em;text-transform:uppercase}.meta,.tags{display:flex;flex-wrap:wrap;gap:12px;color:var(--muted);font-size:13px;margin:18px 0}.eyebrow,.tag{color:var(--c2);font-size:12px;text-transform:uppercase;letter-spacing:.12em}.tag{border:1px solid var(--line);border-radius:20px;padding:2px 9px}.category{color:var(--c2);text-transform:uppercase;letter-spacing:.12em;font-size:12px}h1,h2,h3{font-family:Oswald,sans-serif;line-height:1.2}h1{font-size:clamp(34px,6vw,58px);margin:14px 0}h2{font-size:30px;margin:38px 0 12px}h3{font-size:22px;margin:24px 0 8px}p,li{color:#d2d3df}.cover{width:100%;max-height:460px;object-fit:cover;border-radius:16px;margin:24px 0;background:linear-gradient(135deg,rgba(192,18,27,.35),rgba(143,13,20,.12))}.cover-fallback{height:240px;border:1px solid var(--line);border-radius:16px;background:linear-gradient(135deg,rgba(192,18,27,.35),rgba(143,13,20,.12));display:grid;place-items:center;color:var(--muted)}.cover-fallback[hidden]{display:none}.article{overflow-wrap:anywhere}.article img{max-width:100%;height:auto;border-radius:12px}.article a,.related a{color:var(--c2)}.author{border-top:1px solid var(--line);margin-top:42px;padding-top:24px;color:var(--muted)}.related,.faq{border-top:1px solid var(--line);margin-top:36px;padding-top:12px}footer{border-top:1px solid var(--line);padding-top:24px;margin-top:48px;color:var(--muted);font-size:13px}@media(max-width:600px){.wrap{padding:30px 18px 50px}}</style></head>' +
    '<body><main class="wrap"><a class="brand" href="/">Manpreet Sirohi</a><p class="category">' + escapeHtml(post.category || 'Blog') + '</p>' +
    '<h1>' + escapeHtml(post.title) + '</h1><div class="meta"><span>By ' + escapeHtml(post.author_name || 'Manpreet Sirohi') + '</span>' +
    '<span>Published ' + escapeHtml(dateText(published)) + '</span>' + updatedHtml + '<span>' + readingTime(post.content) + ' min read</span></div>' +
    (post.excerpt ? '<p class="eyebrow">' + escapeHtml(post.excerpt) + '</p>' : '') + imageHtml +
    '<div class="tags">' + tagHtml + '</div><article class="article">' + renderMarkdown(post.content) + '</article>' +
    faqHtml + relatedHtml + '<aside class="author"><strong>About the author</strong><p>' + escapeHtml(post.author_name || 'Manpreet Sirohi') +
    ' is a digital marketer from Kaithal, Haryana, learning Digital Marketing with AI and studying BCA at MDU.</p></aside>' +
    '<footer><a href="/blog.html">All articles</a> · <a href="/">Portfolio home</a></footer></main></body></html>';
}

module.exports = { SITE_URL, getPublishedPosts, renderArticle, renderMarkdown, escapeHtml };
