const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '../.env.test') });

// Runs once before all tests: rebuilds the TEST database from schema.sql
module.exports = async () => {
  const url = process.env.DATABASE_URL;

  // schema.sql drops all tables, so refuse to run against anything not named *test*
  if (!url || !/test/i.test(new URL(url).pathname)) {
    throw new Error('Refusing to run tests: DATABASE_URL must point to a database with "test" in its name');
  }

  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../src/db/schema.sql'), 'utf8');
    await client.query(sql);
  } finally {
    await client.end();
  }
};
