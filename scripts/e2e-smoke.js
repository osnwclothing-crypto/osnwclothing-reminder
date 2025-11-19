const fetch = require('node-fetch');

async function run() {
  const baseFn = process.env.E2E_FUNCTION_BASE_URL; // e.g. https://<region>-<project>.functions.supabase.co
  if (!baseFn) {
    console.log('E2E_FUNCTION_BASE_URL not set, skipping remote function checks.');
    process.exit(0);
  }

  // endpoints to check
  const endpoints = [
    `${baseFn}/get-order-by-reference`,
    `${baseFn}/paystack-init`,
    `${baseFn}/noir-chat`,
  ];

  for (const url of endpoints) {
    console.log('Checking', url);
    try {
      const res = await fetch(url, { method: 'OPTIONS' });
      console.log('Status', res.status);
      if (![200,204].includes(res.status)) {
        console.error('Unexpected status for', url, res.status);
        process.exit(2);
      }
    } catch (e) {
      console.error('Error hitting', url, e);
      process.exit(3);
    }
  }

  console.log('E2E smoke checks passed');
  process.exit(0);
}

run();
