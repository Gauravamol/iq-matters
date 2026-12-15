'use strict';

const serverless = require('serverless-http');

// Cached handler — reused across warm invocations to avoid re-running bootstrapDatabase
let cachedHandler = null;
let initError = null;

async function initHandler() {
  if (cachedHandler !== null) return cachedHandler;
  if (initError !== null) throw initError;

  try {
    const { createApp } = require('../../src/app');
    const app = await createApp();
    cachedHandler = serverless(app);
    return cachedHandler;
  } catch (err) {
    initError = err;
    throw err;
  }
}

exports.handler = async (event, context) => {
  // Prevent the MySQL connection pool from holding the function alive after response
  context.callbackWaitsForEmptyEventLoop = false;

  const fn = await initHandler();

  // Strip the /api prefix added by the Netlify redirect so Express routes match
  const stripped = event.path.startsWith('/api')
    ? event.path.slice(4) || '/'
    : event.path;

  return fn({ ...event, path: stripped }, context);
};
