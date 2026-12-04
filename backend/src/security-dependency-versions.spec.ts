import * as fs from 'fs';
import * as path from 'path';

const repoRoot = path.resolve(__dirname, '../..');

interface NpmLockfile {
  packages: Record<string, { version?: string }>;
}

function readJson(relativePath: string): NpmLockfile {
  return JSON.parse(
    fs.readFileSync(path.join(repoRoot, relativePath), 'utf8'),
  ) as NpmLockfile;
}

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  const length = Math.max(left.length, right.length);

  for (let i = 0; i < length; i += 1) {
    const l = left[i] ?? 0;
    const r = right[i] ?? 0;
    if (l !== r) {
      return l - r;
    }
  }

  return 0;
}

function requireNpmVersion(
  relativePath: string,
  packageName: string,
  minimumVersion: string,
): void {
  const lockfile = readJson(relativePath);
  const entry = lockfile.packages[`node_modules/${packageName}`];

  expect(entry).toBeDefined();
  expect(entry.version).toBeTruthy();
  expect(compareVersions(entry.version as string, minimumVersion)).toBeGreaterThanOrEqual(0);
}

function pnpmVersions(relativePath: string, packageName: string): string[] {
  const text = fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
  const escapedName = packageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^  ${escapedName}@([^:\\s]+):`, 'gm');
  const versions: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    versions.push(match[1]);
  }

  return versions;
}

function requirePnpmVersion(
  relativePath: string,
  packageName: string,
  minimumVersion: string,
  major?: number,
): void {
  const versions = pnpmVersions(relativePath, packageName).filter(
    (version) => major === undefined || version.split('.')[0] === String(major),
  );

  expect(versions.length).toBeGreaterThan(0);
  for (const version of versions) {
    expect(compareVersions(version, minimumVersion)).toBeGreaterThanOrEqual(0);
  }
}

describe('security dependency versions', () => {
  it('resolves cross-spawn at or above 7.1.0', () => {
    requireNpmVersion('backend/package-lock.json', 'cross-spawn', '7.1.0');
    requireNpmVersion('Frontend/package-lock.json', 'cross-spawn', '7.1.0');
    requirePnpmVersion('backend/pnpm-lock.yaml', 'cross-spawn', '7.1.0');
    requirePnpmVersion('Frontend/pnpm-lock.yaml', 'cross-spawn', '7.1.0');
  });

  it('resolves websocket-driver at or above 0.8.0', () => {
    requireNpmVersion('backend/package-lock.json', 'websocket-driver', '0.8.0');
    requirePnpmVersion('backend/pnpm-lock.yaml', 'websocket-driver', '0.8.0');
  });

  it('resolves ws 8.x at or above 8.23.0', () => {
    requireNpmVersion('Frontend/package-lock.json', 'ws', '8.23.0');
    requirePnpmVersion('Frontend/pnpm-lock.yaml', 'ws', '8.23.0', 8);
  });
});
