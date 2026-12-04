// Integração leve com Git: histórico (log), checkpoints (tags) e auto-commit de dados editados pela interface.
import { execFile } from 'node:child_process';
import { ROOT } from './config.js';

function git(args) {
  return new Promise((resolve, reject) => {
    execFile('git', args, { cwd: ROOT, windowsHide: true, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(stderr || err.message)); else resolve(stdout);
    });
  });
}

export async function isRepo() {
  try { return (await git(['rev-parse', '--is-inside-work-tree'])).trim() === 'true'; } catch { return false; }
}

export async function history(limit = 60) {
  if (!(await isRepo())) return { repo: false, commits: [], checkpoints: [] };
  const SEP = '\x1f';
  const out = await git(['log', `-n${limit}`, `--pretty=format:%h${SEP}%an${SEP}%aI${SEP}%s${SEP}%D`]);
  const commits = out.split('\n').filter(Boolean).map(l => {
    const [hash, author, date, subject, refs] = l.split(SEP);
    const tags = (refs || '').split(', ').filter(r => r.startsWith('tag: ')).map(r => r.slice(5));
    return { hash, author, date, subject, tags };
  });
  const tagsOut = await git(['tag', '--list', 'checkpoint-*', '--sort=-creatordate', '--format=%(refname:short)\x1f%(creatordate:iso-strict)\x1f%(subject)']);
  const checkpoints = tagsOut.split('\n').filter(Boolean).map(l => {
    const [name, date, subject] = l.split('\x1f');
    return { name, date, subject };
  });
  let status = '';
  try { status = await git(['status', '--short']); } catch {}
  return { repo: true, commits, checkpoints, dirty: status.trim().split('\n').filter(Boolean).length };
}

/** Commita apenas os arquivos de dados alterados pela interface. Nunca faz push. */
export async function commitData(files, message) {
  if (!(await isRepo())) return { committed: false, reason: 'sem repositório git' };
  try {
    await git(['add', '--', ...files]);
    const staged = await git(['diff', '--cached', '--name-only', '--', ...files]);
    if (!staged.trim()) return { committed: false, reason: 'nada mudou' };
    await git(['commit', '-m', message, '--', ...files]);
    return { committed: true };
  } catch (e) {
    try { await git(['reset', '-q', '--', ...files]); } catch {} // não deixa nada "meio commitado"
    if (/tell me who you are|user\.name|user\.email/i.test(e.message)) {
      return { committed: false, reason: 'o Git deste PC não tem nome configurado (veja o README: git config user.name). Os dados foram salvos; o commit fica pendente.' };
    }
    const msg = e.message.split('\n').filter(l => l && !/^warning:/i.test(l)).join(' ');
    return { committed: false, reason: msg.slice(0, 200) };
  }
}
