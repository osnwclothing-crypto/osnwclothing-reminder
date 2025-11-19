const { execSync } = require('child_process');
const fs = require('fs');

function run(cmd) {
  console.log('> ' + cmd);
  execSync(cmd, { stdio: 'inherit' });
}

try {
  // Run a build to ensure the project compiles
  run('npm run build');

  // Check for build output
  if (!fs.existsSync('dist/index.html')) {
    console.error('Build did not produce dist/index.html');
    process.exit(2);
  }

  console.log('Build success and dist/index.html found.');

  // Optional: hit a function URL if provided in env
  const functionUrl = process.env.SMOKE_FUNCTION_URL;
  if (functionUrl) {
    console.log('Testing function URL:', functionUrl);
    const fetch = require('node-fetch');
    (async () => {
      try {
        const res = await fetch(functionUrl, { method: 'GET' });
        console.log('Function responded with status', res.status);
        process.exit(res.ok ? 0 : 3);
      } catch (e) {
        console.error('Function test failed', e);
        process.exit(4);
      }
    })();
  } else {
    process.exit(0);
  }
} catch (e) {
  console.error('Smoke test failed', e);
  process.exit(1);
}
