// Creates .env with a random session secret and editor password.
import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

if (existsSync('.env')) {
  console.log('.env already exists. Nothing changed.');
} else {
  writeFileSync(
    '.env',
    [
      `SESSION_SECRET=${randomBytes(48).toString('base64url')}`,
      `ADMIN_PASSWORD=${randomBytes(15).toString('base64url')}`,
      'SUPABASE_URL=',
      'SUPABASE_SERVICE_ROLE_KEY=',
      'SUPABASE_BUCKET=portfolio',
      '',
    ].join('\n'),
  );
  console.log('Wrote .env. The editor password is ADMIN_PASSWORD in that file.');
}
