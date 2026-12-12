import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { detectWorktreeGitLock } from '../resourceSafety';

function isUncPath(value: unknown): boolean {
  return String(value).startsWith('\\\\');
}

function blockedUncError(): NodeJS.ErrnoException {
  return Object.assign(new Error('blocked test UNC access'), { code: 'ENOENT' });
}

describe('detectWorktreeGitLock', () => {
  it.skipIf(process.platform !== 'win32')('does not access UNC gitdir, commondir, or backlink targets', async () => {
    const temporaryRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'cindy-worktree-unc-')));
    const unsafePaths: string[] = [];
    const outcomes: Array<string | null> = [];
    const originalLstat = fs.lstat.bind(fs);
    const originalRealpath = fs.realpath.bind(fs);
    const lstatSpy = vi.spyOn(fs, 'lstat').mockImplementation(async (...args) => {
      const candidate = String(args[0]);
      if (isUncPath(candidate)) {
        unsafePaths.push(candidate);
        throw blockedUncError();
      }
      return originalLstat(...args);
    });
    const realpathSpy = vi.spyOn(fs, 'realpath').mockImplementation(async (...args) => {
      const candidate = String(args[0]);
      if (isUncPath(candidate)) {
        unsafePaths.push(candidate);
        throw blockedUncError();
      }
      return originalRealpath(...args);
    });

    try {
      const uncTarget = '\\\\cindy-unc-probe.invalid\\share\\repo\\.git\\worktrees\\probe';
      for (const pointer of ['gitdir', 'commondir', 'backlink'] as const) {
        const repoPath = path.join(temporaryRoot, pointer, 'repo');
        const worktreePath = path.join(repoPath, '.cindy-worktrees', 'probe');
        const gitDir = path.join(repoPath, '.git', 'worktrees', 'probe');
        await fs.mkdir(gitDir, { recursive: true });
        await fs.mkdir(worktreePath, { recursive: true });
        await fs.writeFile(path.join(worktreePath, '.git'), 'gitdir: ' + (pointer === 'gitdir' ? uncTarget : gitDir) + '\n');
        await fs.writeFile(path.join(gitDir, 'commondir'), pointer === 'commondir' ? uncTarget : '../..\n');
        await fs.writeFile(path.join(gitDir, 'gitdir'), pointer === 'backlink' ? uncTarget : path.join(worktreePath, '.git') + '\n');

        try {
          outcomes.push(await detectWorktreeGitLock({ path: worktreePath, baseRepo: repoPath }));
        } catch {
          outcomes.push('rejected');
        }
      }

      expect(unsafePaths).toEqual([]);
      expect(outcomes).toEqual([null, null, null]);
    } finally {
      lstatSpy.mockRestore();
      realpathSpy.mockRestore();
      await fs.rm(temporaryRoot, { recursive: true, force: true });
    }
  });
});