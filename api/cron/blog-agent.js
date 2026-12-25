'use strict';

const bloggerApi = require('../../lib/blogger-api');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const AUTO_BLOG_COVER_URL = 'https://manpreet-portfolio-six.vercel.app/auto-blog-cover.svg';
const DEFAULT_TOPICS = [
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
  'AI workflow for freelancers',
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
const CATEGORIES = [
  'Digital Marketing',
  'Web Development',
  'AI',
  'Video Editing',
  'Content Creation',
  'Personal Learning'
];
const BLOG_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    focus_keyword: { type: 'string' },
    slug: { type: 'string' },
    meta_title: { type: 'string' },
    meta_description: { type: 'string' },
    excerpt: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    outline: { type: 'string' },
    content: { type: 'string' },
    faqs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          answer: { type: 'string' }
        },
        required: ['question', 'answer'],
        additionalProperties: false
      }
    },
    internal_links: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          slug: { type: 'string' }
        },
        required: ['title', 'slug'],
        additionalProperties: false
      }
    },
    facts_to_check: { type: 'array', items: { type: 'string' } }
  },
  required: [
    'title', 'focus_keyword', 'slug', 'meta_title', 'meta_description', 'excerpt',
    'tags', 'outline', 'content', 'faqs', 'internal_links', 'facts_to_check'
  ],
  additionalProperties: false
};
const DEFAULT_SETTINGS = {
  auto_mode: false,
  topics: DEFAULT_TOPICS,
  target_reader: 'Small business owners, creators and beginners who want practical digital marketing guidance.',
  language: 'English',
  category: 'Digital Marketing',
  auto_publish: false,
  blogger_enabled: false,
  blogger_blog_id: ''
};

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(name + ' is not configured.');
  return value;
}

function slugify(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function words(value) {
  return String(value || '').trim().match(/\S+/g) || [];
}

function parseJson(text) {
  let cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) cleaned = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    throw new Error('Groq returned invalid JSON.');
  }
}

function uniqueSlug(base, existing) {
  const clean = slugify(base);
  if (!clean) throw new Error('Groq returned an empty slug.');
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

function factText(value) {
  if (typeof value === 'string') return value.trim();
  if (!value || typeof value !== 'object') return '';
  return safeString(value.text || value.claim || value.fact, 500);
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

function validateDraft(draft, topic, existing, settings) {
  if (!draft || typeof draft !== 'object') throw new Error('Groq returned no draft object.');
  let title = safeString(draft.title, 65);
  let slug = slugify(draft.slug || title);
  const keyword = safeString(draft.focus_keyword, 80).toLowerCase();
  const metaDescription = normalizeMetaDescription(draft.meta_description, keyword);
  let content = safeString(draft.content, 10000);
  const wordCount = words(content).length;
  const h2Count = (content.match(/^##\s+/gm) || []).length;
  const faqs = Array.isArray(draft.faqs) ? draft.faqs : [];
  const tags = Array.isArray(draft.tags) ? draft.tags : [];
  const facts = Array.isArray(draft.facts_to_check) ? draft.facts_to_check : [];
  const category = safeString(settings.category);
  const targetReader = safeString(settings.target_reader);
  const language = safeString(settings.language) || 'English';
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
  if (title.length < 40) title = (title + ' - Practical Guide').slice(0, 65);
  if (title.length > 65) title = title.slice(0, 65).trim();
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push('slug format');
  if (existing.slugs.has(slug)) errors.push('slug duplicate');
  if (words(keyword).length < 2 || words(keyword).length > 5) errors.push('focus keyword length');
  if (existing.keywords.has(keyword)) errors.push('focus keyword duplicate');
  if (!title.toLowerCase().includes(keyword)) errors.push('title keyword');
  const keywordSlug = slugify(keyword);
  if (keywordSlug && !slug.includes(keywordSlug)) {
    slug = uniqueSlug(keywordSlug + '-' + slug, existing.slugs);
  }
  if (!content.slice(0, 300).toLowerCase().includes(keyword)) {
    content = 'This guide explains ' + keyword + ' in a clear, practical way.\n\n' + content;
  }
  if (!metaDescription.toLowerCase().includes(keyword)) errors.push('meta description keyword');
  if (metaDescription.length < 140 || metaDescription.length > 160) errors.push('meta description length');
  if (!safeString(draft.meta_title, 60) || safeString(draft.meta_title, 60).length > 60) errors.push('meta title length');
  if (safeString(draft.excerpt, 200).length > 200) errors.push('excerpt length');
  if (wordCount < 80 || wordCount > 1200) errors.push('article word count');
  if (h2Count < 3 || h2Count > 8) errors.push('H2 count');
  if (/^#\s/m.test(content)) errors.push('H1 in article');
  if (faqs.length < 1 || faqs.length > 5) errors.push('FAQ count');
  if (tags.length < 1 || tags.length > 6) errors.push('tag count');
  if (facts.length < 1) errors.push('facts checklist');
  if (CATEGORIES.indexOf(category) < 0) errors.push('category');
  if (!targetReader) errors.push('target reader');
  if (!safeString(draft.outline)) errors.push('outline');
  if (errors.length) throw new Error('Groq draft failed validation: ' + errors.join(', ') + '. Topic: ' + topic);
  const now = new Date().toISOString();
  return {
    title,
    slug,
    focus_keyword: keyword,
    experience_notes: [],
    target_reader: targetReader,
    language,
    meta_title: safeString(draft.meta_title, 60),
    meta_description: metaDescription,
    excerpt: safeString(draft.excerpt, 200),
    category,
    tags: tags.map(function (tag) { return safeString(tag, 40).toLowerCase(); }).slice(0, 6),
    cover_url: AUTO_BLOG_COVER_URL,
    cover_alt: 'Digital marketing insights and guides cover',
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
      return { text: factText(fact), checked: false };
    }).filter(function (fact) { return fact.text; }),
    facts_checked: false,
    hide_from_google: false,
    status: 'draft',
    scheduled_at: null,
    is_published: false,
    author_name: 'Manpreet Sirohi',
    created_at: now,
    updated_at: now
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

async function loadSettings() {
  const rows = await supabaseRequest('blog_agent_settings?select=*&id=eq.true&limit=1');
  const row = rows[0] || {};
  return {
    auto_mode: row.auto_mode === true,
    topics: Array.isArray(row.topics) && row.topics.length ? row.topics : DEFAULT_SETTINGS.topics,
    target_reader: safeString(row.target_reader) || DEFAULT_SETTINGS.target_reader,
    language: safeString(row.language) || DEFAULT_SETTINGS.language,
    category: safeString(row.category) || DEFAULT_SETTINGS.category,
    auto_publish: row.auto_publish === true,
    blogger_enabled: row.blogger_enabled === true,
    blogger_blog_id: safeString(row.blogger_blog_id) || '',
    last_run_at: row.last_run_at || null,
    last_run_status: row.last_run_status || '',
    last_run_message: row.last_run_message || ''
  };
}

async function saveRunStatus(status, message) {
  const now = new Date().toISOString();
  await supabaseRequest('blog_agent_settings?id=eq.true', {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      last_run_at: now,
      last_run_status: status,
      last_run_message: safeString(message, 1000),
      updated_at: now
    })
  });
}

async function requestGroq(model, prompt, maxTokens, reasoning) {
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env('GROQ_API_KEY'),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a careful blog editor. Return valid JSON only. Never invent personal experiences, statistics, dates, prices, quotes or unsupported facts.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.25,
      max_completion_tokens: maxTokens || 1200,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'blog_post',
          strict: true,
          schema: BLOG_RESPONSE_SCHEMA
        }
      },
      ...(reasoning ? {
        reasoning_effort: 'low',
        reasoning_format: 'hidden'
      } : {})
    })
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error('Groq request failed (' + response.status + '): ' + body.slice(0, 500));
  }
  const result = await response.json();
  const text = result.choices && result.choices[0] && result.choices[0].message &&
    result.choices[0].message.content;
  if (!text) throw new Error('Groq returned no text.');
  return parseJson(text);
}

async function callGroq(prompt, maxTokens) {
  const configuredModel = env('GROQ_MODEL');
  const fallbackModel = 'openai/gpt-oss-120b';
  const primaryModel = configuredModel || fallbackModel;
  try {
    return await requestGroq(primaryModel, prompt, maxTokens, primaryModel === 'openai/gpt-oss-20b');
  } catch (primaryError) {
    if (primaryModel === fallbackModel) throw primaryError;
    try {
      return await requestGroq(fallbackModel, prompt, maxTokens, false);
    } catch (fallbackError) {
      throw new Error(primaryError.message + ' Fallback failed: ' + fallbackError.message);
    }
  }
}

function pickTopic(existing, topics) {
  const configured = (topics || []).map(function (topic) { return safeString(topic); }).filter(Boolean);
  const available = configured.filter(function (topic) {
    return !existing.keywords.has(topic.toLowerCase());
  });
  if (!available.length) throw new Error('All configured blog topics already have a focus keyword.');
  const seed = Date.now() + Math.floor(Math.random() * 100000);
  return available[seed % available.length];
}

async function generateDraft(topic, existing, settings) {
  const published = Array.from(existing.publishedSlugs);
  const prompt =
    'Create one original, useful blog post for Manpreet Sirohi. ' +
    'Topic: "' + topic + '". Language: "' + settings.language + '". ' +
    'Target reader: "' + settings.target_reader + '". Category: "' + settings.category + '". ' +
    'Do not invent personal experiences, statistics, dates, prices, quotes or unsupported facts. ' +
    'Use general advice only and put every factual claim or number in facts_to_check. ' +
    'Return valid JSON only, no Markdown fences. ' +
    'Required keys: title (40-65 chars), focus_keyword (2-5 words), slug (3-6 lowercase hyphenated words), ' +
    'meta_title (<=60 chars, keyword near start, " | Manpreet Sirohi"), meta_description (140-160 chars, keyword once), ' +
    'excerpt (<=200 chars), tags (3-6 lowercase), outline (5-8 H2 headings), ' +
    'content (80-700 words, Markdown with ## H2 and ### H3 only; no H1), ' +
    'faqs (3-5 objects with question and answer), internal_links (only exact slugs from this list: ' +
    JSON.stringify(published) + '), facts_to_check (every factual claim/number, at least 1). ' +
    'The focus keyword must be in title, slug, first 2-3 lines, one H2 and meta_description. ' +
    'Never add a fake personal experience or claim that Manpreet performed a project, study or result.';
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const draft = await callGroq(prompt, 4096);
      draft.slug = uniqueSlug(draft.slug, existing.slugs);
      return validateDraft(draft, topic, existing, settings);
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(function (resolve) { setTimeout(resolve, attempt * 2000); });
    }
  }
  throw lastError;
}

async function runAuto(options) {
  const force = !!(options && options.force);
  let settings;
  try {
    settings = await loadSettings();
    if (!force && !settings.auto_mode) {
      return { ok: true, skipped: true, message: 'Auto Mode is off.' };
    }
    const existing = await loadExisting();
    const topic = pickTopic(existing, settings.topics);
    const draft = await generateDraft(topic, existing, settings);
    const now = new Date().toISOString();
    const publish = settings.auto_publish;
    draft.status = publish ? 'published' : 'draft';
    draft.is_published = publish;
    draft.published_at = publish ? now : null;
    draft.updated_at = now;
    const inserted = await supabaseRequest('blog_posts?select=id,title,slug,status', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(draft)
    });
    let bloggerResult = null;
    if (settings.blogger_enabled) {
      if (!settings.blogger_blog_id) throw new Error('Blogger Blog ID is required when Blogger publishing is enabled.');
      bloggerResult = await bloggerApi.publishPost(draft, {
        blogId: settings.blogger_blog_id,
        publish
      });
    }
    const message = settings.blogger_enabled
      ? (publish ? 'Blog post generated and published to Supabase and Blogger.' :
        'Blog draft generated in Supabase and Blogger. Review both before publishing.')
      : (publish ? 'Blog post generated and published.' : 'Blog draft generated. Review it before publishing.');
    await saveRunStatus('success', message);
    return {
      ok: true,
      topic,
      post: inserted[0] || draft,
      auto_publish: publish,
      blogger: bloggerResult,
      message
    };
  } catch (error) {
    if (settings) {
      try {
        await saveRunStatus('failed', error.message);
      } catch (statusError) {
        throw new Error(error.message + ' Last run status could not be saved: ' + statusError.message);
      }
    }
    throw error;
  }
}

async function blogAgent(req, res) {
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
    const result = await runAuto({ force: false });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(result));
  } catch (error) {
    console.error('Auto Blog Agent failed:', error.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: error.message }));
  }
}

module.exports = blogAgent;
module.exports.runAuto = runAuto;
