#!/usr/bin/env node
// Preflight for submitting this plugin to awesome-dsh-plugin (= what dshmarkt reads).
// Read-only: only fetches public GitHub data, never pushes anything.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OWNER = 'canik11';
const REPO = 'dsh-client-violet-grid';
const ENTRY_PATH = `data/plugins/${OWNER}__${REPO}.yml`;
const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const entry = `url: https://github.com/${OWNER}/${REPO}
name: ${OWNER}/${REPO}
category: theme
description:
  en: 'Deep-violet DSH theme: a canvas backdrop mixes small squares with hex glyphs, the mix ratio and flow speed have sliders, the backdrop speeds up while a session runs, and a draggable pixel whale desk pet sits at the top-right of the composer card.'
  zh: '暗紫数码方格主题：画布背景把小方格与十六进制字符按比例混合，比例和流速有滑杆，会话执行任务时背景加快，输入框卡片右上角还有一只可拖动的像素小鲸鱼。'
`;

async function getJson(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'violet-grid-preflight', accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

(async () => {
  const repo = await getJson(`https://api.github.com/repos/${OWNER}/${REPO}`);
  const ageHours = (Date.now() - new Date(repo.created_at).getTime()) / 3600000;
  const pkg = JSON.parse(fs.readFileSync(path.join(repoDir, 'package.json'), 'utf8'));
  const patchFile = pkg.dsh?.bundle?.patch;
  const patchExists = Boolean(patchFile) && fs.existsSync(path.join(repoDir, patchFile));

  let alreadyListed = false;
  try {
    const res = await fetch(`https://raw.githubusercontent.com/awesome-dsh-plugin/awesome-dsh-plugin/main/${ENTRY_PATH}`, { method: 'HEAD' });
    alreadyListed = res.status === 200;
  } catch {
    alreadyListed = false;
  }

  const report = {
    repository: {
      default_branch: repo.default_branch,
      created_at: repo.created_at,
      age_hours: Math.round(ageHours * 10) / 10,
      age_ok: ageHours >= 24,
      topics: repo.topics,
      has_dsh_plugin_topic: (repo.topics || []).includes('dsh-plugin'),
    },
    bundle: { patch: patchFile ?? null, patch_file_exists: patchExists, client_platform: pkg.dsh?.client?.platform ?? null },
    entry_already_listed: alreadyListed,
    preview_svg_bytes: fs.existsSync(path.join(repoDir, 'docs/preview.svg')) ? fs.statSync(path.join(repoDir, 'docs/preview.svg')).size : null,
    entry_file: { path: ENTRY_PATH, content: entry },
  };
  report.blockers = [
    ...(report.repository.age_ok ? [] : [`repository is only ${report.repository.age_hours}h old; awesome-dsh-plugin CI requires >= 24h`]),
    ...(report.repository.has_dsh_plugin_topic ? [] : ['repository is missing the dsh-plugin topic']),
    ...(patchExists ? [] : ['dsh.bundle.patch is missing or points at a missing file']),
    ...(alreadyListed ? ['entry file already exists upstream'] : []),
    'submitting the entry needs an authenticated GitHub account: either run `gh auth login` (the gh CLI is not installed here) or open a PR by hand at github.com/awesome-dsh-plugin/awesome-dsh-plugin/edit/main/' + ENTRY_PATH,
  ];
  console.log(JSON.stringify(report, null, 2));
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
