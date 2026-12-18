'use strict';
/**
 * Vercel serverless entry point.
 *
 * vercel.json rewrites every request (pages, static assets and /api/*) to
 * this function, which simply hands the request to the Express app defined
 * in ../server.js. The same server.js still runs standalone with
 * `npm start` locally or on Render — see the bottom of that file.
 *
 * Required environment variables on Vercel:
 *   DATABASE_URL  Neon PostgreSQL connection string
 *   JWT_SECRET    long random secret
 *   NODE_ENV      production
 */
module.exports = require('../server');
