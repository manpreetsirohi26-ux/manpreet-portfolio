'use strict';

const { SITE_URL, getPublishedPosts, escapeHtml } = require('../lib/blog-utils');

module.exports = async function sitemap(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end('Method not allowed.');
    return;
  }
  try {
    const posts = await getPublishedPosts(
      'select=slug,published_at,updated_at,hide_from_google&is_published=eq.true&order=published_at.desc'
    );
    const entries = [
      '<url><loc>' + SITE_URL + '/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>',
      '<url><loc>' + SITE_URL + '/blog.html</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>'
    ];
    posts.filter(function (post) {
      return !post.hide_from_google && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug || '');
    }).forEach(function (post) {
      const modified = post.updated_at || post.published_at;
      entries.push('<url><loc>' + SITE_URL + '/blog/' + escapeHtml(encodeURIComponent(post.slug)) + '</loc>' +
        (modified ? '<lastmod>' + new Date(modified).toISOString().slice(0, 10) + '</lastmod>' : '') +
        '<changefreq>monthly</changefreq><priority>0.7</priority></url>');
    });
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800');
    res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries.join('') + '</urlset>');
  } catch (error) {
    console.error('Could not build blog sitemap:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Sitemap is temporarily unavailable.');
  }
};
