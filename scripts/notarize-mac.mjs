import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version;
const profile = process.env.NOTARY_KEYCHAIN_PROFILE || 'MacDamNotary';
const signingIdentity =
  process.env.CSC_NAME || 'Developer ID Application: JOOWAN KIM (6G55J464M8)';

function run(cmd, args) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  return execFileSync(cmd, args, { cwd: rootDir, stdio: 'inherit' });
}

function runCapture(cmd, args) {
  return execFileSync(cmd, args, { cwd: rootDir, encoding: 'utf8' });
}

const appBundles = [
  path.join(rootDir, 'release', 'mac-arm64', 'Kkachi.app'),
  path.join(rootDir, 'release', 'mac', 'Kkachi.app'),
];

for (const appPath of appBundles) {
  if (!fs.existsSync(appPath)) {
    throw new Error(`Missing .app bundle: ${appPath}`);
  }
  run('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath]);
}

const dmgFiles = [
  path.join(rootDir, 'release', `Kkachi-${version}-macOS-arm64.dmg`),
  path.join(rootDir, 'release', `Kkachi-${version}-macOS-x64.dmg`),
];

for (const dmgPath of dmgFiles) {
  if (!fs.existsSync(dmgPath)) {
    throw new Error(`Missing DMG artifact: ${dmgPath}`);
  }

  let dmgSigned = false;
  try {
    run('codesign', ['--verify', '--verbose=2', dmgPath]);
    dmgSigned = true;
  } catch {
    dmgSigned = false;
  }

  if (!dmgSigned) {
    run('codesign', ['--force', '--sign', signingIdentity, '--timestamp', dmgPath]);
    run('codesign', ['--verify', '--verbose=2', dmgPath]);
  }

  console.log(`\nSubmitting for notarization (${profile}): ${path.basename(dmgPath)}`);
  const submitOut = runCapture('xcrun', [
    'notarytool',
    'submit',
    dmgPath,
    '--keychain-profile',
    profile,
    '--wait',
  ]);
  console.log(submitOut);
  if (!/status:\s*Accepted/i.test(submitOut)) {
    throw new Error(`Notarization was not accepted for ${dmgPath}`);
  }

  run('xcrun', ['stapler', 'staple', dmgPath]);
  run('xcrun', ['stapler', 'validate', dmgPath]);
  run('spctl', ['-a', '-t', 'open', '--context', 'context:primary-signature', '-vv', dmgPath]);
}

console.log(`\nAll macOS DMGs signed, notarized, stapled, and verified for v${version}.`);
