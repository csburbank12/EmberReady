// Builds the Ember Ready website (support page and privacy policy) into _site/ from site/.
// Run: node scripts/build-site.mjs        (GitHub Actions runs it for you on every push to main)
// Needs only Node.js, no packages.
//
// The support contact comes from the SUPPORT_EMAIL repository variable if you set one
// (Settings > Secrets and variables > Actions > Variables); otherwise it links to GitHub Issues.
import { readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');

const repo = process.env.GITHUB_REPOSITORY || 'csburbank12/EmberReady';
const email = (process.env.SUPPORT_EMAIL || '').trim();
const contactUrl = email ? `mailto:${email}` : `https://github.com/${repo}/issues/new`;
const contactLabel = email || 'Send a message on GitHub';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

rmSync(out, { recursive: true, force: true });
cpSync(join(root, 'site'), out, { recursive: true });

for (const file of ['index.html', 'privacy/index.html']) {
  let s = readFileSync(join(out, file), 'utf8');
  s = s.replaceAll('{{CONTACT_URL}}', esc(contactUrl)).replaceAll('{{CONTACT_LABEL}}', esc(contactLabel));
  if (/{{[A-Z_]+}}/.test(s)) throw new Error(`${file} still has a {{placeholder}}`);
  writeFileSync(join(out, file), s);
}
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Built _site/ (contact: ${contactLabel})`);
