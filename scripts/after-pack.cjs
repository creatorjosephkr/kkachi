const path = require('node:path');
const { execFileSync } = require('node:child_process');

/**
 * Electron-builder afterPack hook.
 * When building unsigned macOS bundles (no CSC_LINK / Developer ID),
 * Electron's prebuilt binary retains an invalidated signature after
 * electron-builder edits Info.plist and copies extraResources (e.g. ko.lproj).
 * Re-signing ad-hoc (`-`) restores a valid bundle seal so macOS does not
 * report the app as damaged and move it to the Trash.
 */
function hasLocalDeveloperIdIdentity() {
  if (process.env.CSC_IDENTITY_AUTO_DISCOVERY === 'false') {
    return false;
  }
  try {
    const out = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning'], {
      encoding: 'utf8',
    });
    return /Developer ID Application:/i.test(out);
  } catch {
    return false;
  }
}

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') {
    return;
  }
  // Skip if a real Apple Developer signing identity is configured or available locally
  if (process.env.CSC_LINK || process.env.CSC_NAME || hasLocalDeveloperIdIdentity()) {
    return;
  }

  const appName = `${context.packager.appInfo.productFilename}.app`;
  const appPath = path.join(context.appOutDir, appName);

  console.log(`[afterPack] Ad-hoc signing macOS bundle: ${appPath}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], {
    stdio: 'inherit',
  });
};
