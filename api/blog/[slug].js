'use strict';

const { getPublishedPosts, renderArticle } = require('../../lib/blog-utils');

module.exports = async function blogArticle(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end('Method not allowed.');
    return;
  }
  const slug = String(req.query && req.query.slug || '').toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Article not found.');
    return;
  }
  try {
    const posts = await getPublishedPosts(
      'select=*&slug=eq.' + encodeURIComponent(slug) + '&is_published=eq.true&limit=1'
    );
    if (!posts.length) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Article not found</title><h1>Article not found</h1><a href="/blog.html">Back to blog</a></html>');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.end(renderArticle(posts[0]));
  } catch (error) {
    console.error('Could not render blog article:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Blog article is temporarily unavailable.');
  }
};
