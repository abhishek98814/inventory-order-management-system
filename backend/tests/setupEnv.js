// Runs before each test file, before env.js is loaded.
// dotenv never overrides existing variables, so .env.test wins over .env
require('dotenv').config({ path: require('path').join(__dirname, '../.env.test') });
