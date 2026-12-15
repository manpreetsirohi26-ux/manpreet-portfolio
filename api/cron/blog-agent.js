'use strict';

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const DEFAULT_EXPERIENCE = [
  'I am studying BCA at Maharshi Dayanand University.',
  'I am learning Digital Marketing with AI at Zed-King.',
  'I build portfolio projects and create digital marketing content.'
];
const CATEGORIES = [
  'Digital Marketing',
  'Web Development',
  'AI',
  'Video Editing',
  'Content Creation',
  'Personal Learning'
];
const TOPICS = [
  'digital marketing for beginners',
  'social media content planning',
  'SEO keyword research for small websites',
  'YouTube SEO for new creators',
  'AI tools for content creation',
  'writing better AI prompts',
  'building a portfolio website',
  'portfolio projects for BCA students',
  'Instagram content strategy',
  'content calendar for small businesses',
  'personal branding for freelancers',
  'email marketing for beginners',
  'website analytics for beginners',
  'local SEO for small businesses',
  'AI chatbots for small businesses',
  'repurposing one idea into multiple posts',
  'lead generation through content',
  'Canva design workflow',
  'website copywriting basics',
  'learning digital marketing with AI'
];

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(name + ' is not configured.');
  return value;
}

function slugify(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g,'');
}

function words(value) {
  return String(value || '').trim().match(/\S+/g) || [];
}

function parseJson(text) {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    throw new Error('Gemini returned invalid JSON.');
  }
}

function uniqueSlug(base, existing) {
  const clean = slugify(base);
  if (!clean) throw new Error('Gemini returned an empty slug.');
  if (!existing.has(clean)) return clean;
  let number = 2;
  while (existing.has(clean + '-' + number)) number += 1;
  return clean + '-' + number;
}

function safeString(value, max) {
  const text = String(value || '').trim();
  return max ? text.slice(0, max) : text;
}

function titleCase(value) {
  return String(value || '').replace(/\b[a-z]/g, function (letter) { return letter.toUpperCase(); });
}

function normalizeMetaDescription(value, keyword) {
  let text = safeString(value, 160);
  if (!text.toLowerCase().includes(keyword)) text = keyword + ': ' + text;
  const suffix = ' Learn practical steps and useful guidance for better results.';
  while (text.length < 140) text += suffix;
  if (text.length > 160) {
    text = text.slice(0, 160);
    const boundary = text.lastIndexOf(' ');
    if (boundary >= 140) text = text.slice(0, boundary);
  }
  return text.trim();
}

function validateDraft(draft, topic, existing) {
  let title = safeString(draft.title, 65);
  const slug = slugify(draft.slug);
  const keyword = safeString(draft.focus_keyword, 80).toLowerCase();
  let metaDescription = normalizeMetaDescription(draft.meta_description, keyword);
  let content = safeString(draft.content, 10000);
  const wordCount = words(content).length;
  const h2Count = (content.match(/^##\s+/gm) || []).length;
  const faqs = Array.isArray(draft.faqs) ? draft.faqs : [];
  const tags = Array.isArray(draft.tags) ? draft.tags : [];
  const facts = Array.isArray(draft.facts_to_check) ? draft.facts_to_check : [];
  let internalLinks = Array.isArray(draft.internal_links) ? draft.internal_links.filter(function (link) {
    return link && existing.publishedSlugs.has(slugify(link.slug));
  }) : [];
  if (internalLinks.length < 2) {
    existing.publishedPosts.forEach(function (post) {
      if (internalLinks.length >= 2) return;
      if (!internalLinks.some(function (link) { return slugify(link.slug) === post.slug; })) {
        internalLinks.push({ title: post.title, slug: post.slug });
      }
    });
  }
  const errors = [];
  if (keyword && !title.toLowerCase().includes(keyword)) {
    title = titleCase(keyword) + ': ' + title;
    title = title.slice(0, 65);
  }
  if (title.length < 40 || title.length > 65) errors.push('title length');
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push('slug format');
  if (existing.slugs.has(slug)) errors.push('slug duplicate');
  if (words(keyword).length < 2 || words(keyword).length > 5) errors.push('focus keyword length');
  if (existing.keywords.has(keyword)) errors.push('focus keyword duplicate');
  if (!title.toLowerCase().includes(keyword)) errors.push('title keyword');
  if (!slug.includes(slugify(keyword))) errors.push('slug keyword');
  if (!content.slice(0, 300).toLowerCase().includes(keyword)) {
    content = 'This guide explains ' + keyword + ' in a clear, practical way.\n\n' + content;
  }
  if (!metaDescription.toLowerCase().includes(keyword)) errors.push('meta description keyword');
  if (metaDescription.length < 140 || metaDescription.length > 160) errors.push('meta description length');
  if (safeString(draft.meta_title, 60).length > 60) errors.push('meta title length');
  if (safeString(draft.excerpt, 200).length > 200) errors.push('excerpt length');
  if (wordCount < 800 || wordCount > 1500) errors.push('article word count');
  if (h2Count < 5 || h2Count > 8) errors.push('H2 count');
  if (/^#\s/m.test(content)) errors.push('H1 in article');
  if (faqs.length < 3 || faqs.length > 5) errors.push('FAQ count');
  if (tags.length < 3 || tags.length > 6) errors.push('tag count');
  if (facts.length < 1) errors.push('facts checklist');
  if (CATEGORIES.indexOf(safeString(draft.category)) < 0) errors.push('category');
  if (!safeString(draft.target_reader)) errors.push('target reader');
  if (!safeString(draft.outline)) errors.push('outline');
  if (errors.length) throw new Error('Gemini draft failed validation: ' + errors.join(', ') + '. Topic: ' + topic);
  return {
    title,
    slug,
    focus_keyword: keyword,
    experience_notes: draft.experience_notes,
    target_reader: safeString(draft.target_reader, 180),
    language: 'English',
    meta_title: safeString(draft.meta_title, 60),
    meta_description: metaDescription,
    excerpt: safeString(draft.excerpt, 200),
    category: safeString(draft.category, 60),
    tags: tags.map(function (tag) { return safeString(tag, 40).toLowerCase(); }).slice(0, 6),
    cover_url: null,
    cover_alt: '',
    content,
    outline: safeString(draft.outline, 5000),
    outline_approved: false,
    faqs: faqs.map(function (faq) {
      return { question: safeString(faq.question, 180), answer: safeString(faq.answer, 1000) };
    }),
    internal_links: internalLinks.slice(0, 3).map(function (link) {
      return { title: safeString(link.title, 120), slug: slugify(link.slug) };
    }),
    facts_to_check: facts.map(function (fact) {
      return { text: safeString(fact, 500), checked: false };
    }),
    facts_checked: false,
    hide_from_google: false,
    status: 'draft',
    scheduled_at: null,
    is_published: false,
    author_name: 'Manpreet Sirohi',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

async function supabaseRequest(path, options) {
  const url = env('SUPABASE_URL').replace(/\/+$/, '');
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const supplied = options || {};
  const headers = Object.assign({
    apikey: key,
    Authorization: 'Bearer ' + key,
    Accept: 'application/json',
    'Content-Type': 'application/json'
  }, supplied.headers || {});
  const response = await fetch(url + '/rest/v1/' + path, Object.assign({
    method: 'GET'
  }, supplied, { headers }));
  if (!response.ok) {
    const body = await response.text();
    throw new Error('Supabase request failed (' + response.status + '): ' + body.slice(0, 500));
  }
  return response.json();
}

async function loadExisting() {
  const posts = await supabaseRequest('blog_posts?select=id,title,slug,focus_keyword,status&order=created_at.desc&limit=100');
  const publishedPosts = posts.filter(function (post) { return post.status === 'published' && post.slug; });
  return {
    slugs: new Set(posts.map(function (post) { return post.slug; }).filter(Boolean)),
    keywords: new Set(posts.map(function (post) { return String(post.focus_keyword || '').toLowerCase(); }).filter(Boolean)),
    publishedSlugs: new Set(publishedPosts.map(function (post) { return post.slug; })),
    publishedPosts
  };
}

async function callGemini(apiKey, prompt, maxOutputTokens) {
  const response = await fetch(GEMINI_URL + '?key=' + encodeURIComponent(apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: maxOutputTokens || 32768,
        responseMimeType: 'application/json'
      }
    })
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error('Gemini request failed (' + response.status + '): ' + body.slice(0, 500));
  }
  const result = await response.json();
  const text = result.candidates && result.candidates[0] && result.candidates[0].content &&
    result.candidates[0].content.parts && result.candidates[0].content.parts[0] &&
    result.candidates[0].content.parts[0].text;
  if (!text) throw new Error('Gemini returned no text.');
  return parseJson(text);
}

function pickTopic(existing) {
  const available = TOPICS.filter(function (topic) {
    return !existing.keywords.has(topic);
  });
  if (!available.length) throw new Error('All configured blog topics already have a focus keyword.');
  const seed = Date.now() + Math.floor(Math.random() * 100000);
  return available[seed % available.length];
}

async function generateDraft(topic, existing, experienceNotes) {
  const apiKey = env('GEMINI_API_KEY');
  const published = Array.from(existing.publishedSlugs);
  const prompt =
    'Create one original, useful blog draft for Manpreet Sirohi. ' +
    'Topic: "' + topic + '". Language: English. ' +
    'Use only these true experience notes: ' + JSON.stringify(experienceNotes) + '. ' +
    'Never invent facts, numbers, studies, quotes, prices, dates or experiences. ' +
    'Use Indian units where relevant. No clickbait or false promises. ' +
    'Return valid JSON only, no Markdown fences. ' +
    'Required keys: title (40-65 chars), title_options (3), focus_keyword (2-5 words), slug (3-6 lowercase hyphenated words), ' +
    'meta_title (<=60 chars, keyword near start, " | Manpreet Sirohi"), meta_description (140-160 chars, keyword once), ' +
    'excerpt (<=200 chars), category, tags (3-6 lowercase), target_reader, outline (5-8 H2 headings), ' +
    'content (at least 900 words and no more than 1500 words, Markdown with ## H2 and ### H3 only; no H1), ' +
    'faqs (3-5 objects with question and answer), internal_links (only exact slugs from this list: ' +
    JSON.stringify(published) + '), facts_to_check (every factual claim/number, at least 1), ' +
    'experience_notes (copy the supplied notes exactly). ' +
    'The focus keyword must be in title, slug, first 2-3 lines, one H2 and meta_description. ' +
    'Use the experience notes in at least two places in the article.';
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let draft;
    try {
      draft = await callGemini(apiKey, prompt, 32768);
      draft.experience_notes = experienceNotes;
      draft.slug = uniqueSlug(draft.slug, existing.slugs);
      return validateDraft(draft, topic, existing);
    } catch (error) {
      lastError = error;
      if (/article word count/.test(error.message) && draft && draft.content) {
        try {
          const expanded = await callGemini(apiKey,
            'Expand this existing article to at least 900 words and no more than 1500 words. ' +
            'Preserve every heading, factual claim, experience note and the focus keyword. ' +
            'Do not invent facts, numbers, quotes, dates or experiences. Keep Markdown with ## H2/### H3 headings and no H1. ' +
            'Return valid JSON only with key "content". Existing article: ' + draft.content,
            32768
          );
          draft.content = expanded.content;
          return validateDraft(draft, topic, existing);
        } catch (expansionError) {
          lastError = expansionError;
        }
      }
      if (attempt < 3) await new Promise(function (resolve) { setTimeout(resolve, attempt * 2000); });
    }
  }
  throw lastError;
}

module.exports = async function blogAgent(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, POST');
    res.end('Method not allowed.');
    return;
  }
  try {
    const secret = env('CRON_SECRET');
    const authorization = req.headers && req.headers.authorization;
    if (authorization !== 'Bearer ' + secret) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Unauthorized cron request.' }));
      return;
    }
    const existing = await loadExisting();
    const topic = pickTopic(existing);
    let experienceNotes = DEFAULT_EXPERIENCE;
    if (process.env.BLOG_AGENT_EXPERIENCE_NOTES) {
      const custom = JSON.parse(process.env.BLOG_AGENT_EXPERIENCE_NOTES);
      if (!Array.isArray(custom) || custom.length < 3 || custom.length > 5) {
        throw new Error('BLOG_AGENT_EXPERIENCE_NOTES must be a JSON array with 3-5 strings.');
      }
      experienceNotes = custom.map(function (note) { return String(note).trim(); }).filter(Boolean);
    }
    const draft = await generateDraft(topic, existing, experienceNotes);
    const inserted = await supabaseRequest('blog_posts?select=id,title,slug,status', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(draft)
    });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      ok: true,
      topic,
      draft: inserted[0] || draft,
      message: 'Blog draft created. Review it in the admin Blog tab before publishing.'
    }));
  } catch (error) {
    console.error('Auto Blog Agent failed:', error.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: error.message }));
  }
};
