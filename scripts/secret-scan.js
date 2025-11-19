const fs = require('fs');
const path = require('path');

const root = process.cwd();
const patterns = [
  /SUPABASE_SERVICE_ROLE_KEY/i,
  /PAYSTACK_SECRET_KEY/i,
  /RESEND_API_KEY/i,
  /SIGNUP_WEBHOOK_SECRET/i,
  /LOVABLE_API_KEY/i,
  /-----BEGIN PRIVATE KEY-----/i,
  /AKIA[0-9A-Z]{16}/i, // AWS access key id
];

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      if (['.git', 'node_modules', 'supabase/migrations'].includes(file)) return;
      results = results.concat(walk(filePath));
    } else {
      results.push(filePath);
    }
  });
  return results;
}

const files = walk(root).filter(f => f.endsWith('.ts') || f.endsWith('.js') || f.endsWith('.env') || f.endsWith('.md') || f.endsWith('.yaml') || f.endsWith('.yml') || f.endsWith('.json'));
let found = [];
files.forEach((file) => {
  try {
    const content = fs.readFileSync(file, 'utf8');
    patterns.forEach((pat) => {
      if (pat.test(content)) {
        found.push({ file, pattern: pat.toString() });
      }
    });
  } catch (e) {
    // ignore
  }
});

if (found.length) {
  console.error('Potential secrets found:');
  found.forEach(f => console.error(`${f.file} matches ${f.pattern}`));
  process.exit(2);
}

console.log('No obvious secrets found.');
process.exit(0);
