'use strict';

const blogAgent = require('../cron/blog-agent');

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(name + ' is not configured.');
  return value;
}

async function verifyAdmin(req) {
  const authorization = req.headers && req.headers.authorization;
  const match = authorization && authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const error = new Error('Login required.');
    error.statusCode = 401;
    throw error;
  }
  const response = await fetch(env('SUPABASE_URL').replace(/\/+$/, '') + '/auth/v1/user', {
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      Authorization: 'Bearer ' + match[1]
    }
  });
  if (!response.ok) {
    const error = new Error('Login session is invalid or expired.');
    error.statusCode = 401;
    throw error;
  }
  const user = await response.json();
  const adminEmail = process.env.ADMIN_EMAIL || 'manpreetsirohi26@gmail.com';
  if (!user.email || user.email.toLowerCase() !== adminEmail.toLowerCase()) {
    const error = new Error('This account is not allowed to run the blog agent.');
    error.statusCode = 403;
    throw error;
  }
}

module.exports = async function blogAutoAdmin(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end('Method not allowed.');
    return;
  }
  try {
    await verifyAdmin(req);
    const result = await blogAgent.runAuto({ force: true });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(result));
  } catch (error) {
    console.error('Admin Blog Agent failed:', error.message);
    res.statusCode = error.statusCode || 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: error.message }));
  }
};
