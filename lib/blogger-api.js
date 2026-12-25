'use strict';

const { escapeHtml, renderMarkdown } = require('./blog-utils');

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const BLOGGER_API_URL = 'https://blogger.googleapis.com/v3';

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(name + ' is not configured.');
  return value;
}

async function accessToken() {
  if (process.env.BLOGGER_ACCESS_TOKEN) return process.env.BLOGGER_ACCESS_TOKEN;
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      client_secret: env('GOOGLE_CLIENT_SECRET'),
      refresh_token: env('GOOGLE_REFRESH_TOKEN'),
      grant_type: 'refresh_token'
    })
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error('Google OAuth token refresh failed (' + response.status + '): ' + body.slice(0, 500));
  }
  const data = await response.json();
  if (!data.access_token) throw new Error('Google OAuth returned no access token.');
  return data.access_token;
}

function blogId(value) {
  const id = String(value || '').trim();
  if (!/^\d+$/.test(id)) throw new Error('Blogger Blog ID must contain digits only.');
  return id;
}

function bloggerContent(post) {
  const excerpt = post.excerpt ? '<p><strong>' + escapeHtml(post.excerpt) + '</strong></p>' : '';
  return excerpt + renderMarkdown(post.content);
}

async function publishPost(post, options) {
  const id = blogId(options && options.blogId);
  const isDraft = !(options && options.publish);
  const token = await accessToken();
  const endpoint = BLOGGER_API_URL + '/blogs/' + encodeURIComponent(id) +
    '/posts?isDraft=' + (isDraft ? 'true' : 'false');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      kind: 'blogger#post',
      blog: { id },
      title: post.title,
      content: bloggerContent(post),
      labels: Array.isArray(post.tags) ? post.tags.slice(0, 20) : []
    })
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error('Blogger post request failed (' + response.status + '): ' + body.slice(0, 500));
  }
  const result = await response.json();
  return {
    id: result.id || '',
    url: result.url || '',
    status: result.status || (isDraft ? 'DRAFT' : 'LIVE')
  };
}

module.exports = { publishPost };
