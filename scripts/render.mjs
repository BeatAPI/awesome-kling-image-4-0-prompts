// Generate the two repository indexes, 3-column visual card grids, and 100 case pages from the shared catalog.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(readFileSync(join(root, 'data/catalog.json'), 'utf8'));
const check = process.argv.includes('--check');
const site = 'https://beatapi.io';
const gallery = '/kling-image-4-0-prompts';
const modelRoute = '/kling-4-0-image-api';
const detail = '/prompts/kling-image-4-0';
const docsUrl = 'https://beatapi.io/docs/quick-guide';
const official = 'https://kling.ai/quickstart/kling-image-4-user-guide';
const utm = 'utm_source=github&utm_medium=readme&utm_campaign=awesome-kling-image-4-0-prompts';

const categories = {
  'image-set': ['Coordinated image sets', '连续组图', 'coordinated-image-sets', '连续组图'],
  'long-image': ['Ecommerce & website long images', '电商与网页长图', 'ecommerce--website-long-images', '电商与网页长图'],
  typography: ['Typography & layout', '文字排版', 'typography--layout', '文字排版'],
  'reference-edit': ['Reference-guided editing', '参考图编辑', 'reference-guided-editing', '参考图编辑'],
  photography: ['Photography & character design', '摄影与角色设计', 'photography--character-design', '摄影与角色设计'],
};

const related = [
  ['Nano Banana 3', '/nano-banana-3-prompts', 'awesome-nano-banana-3-prompts'],
  ['MiniMax H3 Image', '/minimax-h3-image-prompts', 'awesome-minimax-h3-image-prompts'],
  ['Seedream 5.5', '/seedream-5-5-prompts', 'awesome-seedream-5-5-prompts'],
  ['GPT Image 2.6', '/gpt-image-2-6-prompts', 'awesome-gpt-image-2-6-prompts'],
  ['MiniMax H3 Video', '/minimax-h3-prompts', 'awesome-minimax-h3-prompts'],
];

const items = [...data.examples, ...data.prompts];
const ids = new Set();
const prompts = new Set();
const outputs = new Set();

function require(condition, message) {
  if (!condition) throw new Error(message);
}

function escHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

require(data.model === 'Kling Image 4.0', 'Incorrect model');
require(data.examples.length >= 50 && data.prompts.length >= 50, 'Expected at least 50 source examples and 50 prompts');
require(existsSync(join(root, 'assets/readme-hero.png')), 'Missing hero cover assets/readme-hero.png');
require(new Set(data.community.map((item) => item.source)).size === data.community.length, 'Duplicate community source');

for (const item of data.community) {
  require(/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/.test(item.source), 'Invalid X post URL');
  if (item.promptSource) {
    require(/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/.test(item.promptSource), 'Invalid X prompt URL');
  }
}
require(data.examples.every((item) => item.itemType === 'example'), 'Source example in the wrong section');
require(data.prompts.every((item) => item.itemType === 'template'), 'Template in the wrong section');

for (const item of data.featured) {
  require(existsSync(join(root, `assets/previews/${item.slug}.webp`)), `Missing featured preview: ${item.slug}`);
}

for (const item of items) {
  require(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) && !ids.has(item.slug), `Duplicate or invalid slug: ${item.slug}`);
  ids.add(item.slug);
  require(Object.hasOwn(categories, item.category), `Unknown category: ${item.slug}`);
  require(['en', 'zh', 'ja'].every((locale) => item.title[locale]?.trim()), `Missing title: ${item.slug}`);
  if (item.itemType === 'example') {
    require(item.source.startsWith(official + '#:~:text='), `Missing source locator: ${item.slug}`);
    require(item.outputs.length > 0, `Missing source output: ${item.slug}`);
    require(existsSync(join(root, `assets/previews/${item.slug}.webp`)), `Missing local preview: assets/previews/${item.slug}.webp`);
    for (const url of [...item.outputs, ...item.references]) {
      const asset = new URL(url);
      require(asset.protocol === 'https:' && asset.hostname.endsWith('.klingai-cdn-aws.com'), `Unexpected source image: ${url}`);
    }
    for (const output of item.outputs) {
      require(!outputs.has(output), `Duplicate source output: ${item.slug}`);
      outputs.add(output);
    }
  } else {
    require(item.prompt.trim().length > 60 && !prompts.has(item.prompt), `Missing or duplicate prompt: ${item.slug}`);
    prompts.add(item.prompt);
    const refIds = [...item.prompt.matchAll(/@image_(\d+)/g)].map((match) => Number(match[1]));
    require(Math.max(0, ...refIds) === item.referenceIds.length, `Unmatched references: ${item.slug}`);
    require(item.category !== 'image-set' || item.settings.images >= 2, `Missing set count: ${item.slug}`);
    require(item.settings.mode !== 'ecommerce' || item.referenceIds.length > 0, `Missing product input: ${item.slug}`);
  }
}

function output(path, contents) {
  const target = join(root, path);
  const next = contents.trimEnd() + '\n';
  if (check) {
    require(readFileSync(target, 'utf8') === next, `Generated file is stale: ${path}`);
  } else {
    writeFileSync(target, next);
  }
}

function withUtm(url) {
  return `${url}?${utm}`;
}

function renderCardGrid(cards) {
  const rows = [];
  for (let i = 0; i < cards.length; i += 3) {
    const slice = cards.slice(i, i + 3);
    const cells = slice.map((card) =>
      [
        `    <td width="33%" valign="top">`,
        `      <a href="${escHtml(card.href)}"><img src="${escHtml(card.img)}" alt="${escHtml(card.title)}" width="100%" /></a><br />`,
        `      <strong><a href="${escHtml(card.href)}">${escHtml(card.title)}</a></strong><br />`,
        `      ${card.line2}<br />`,
        `      <sub>${escHtml(card.sub)}</sub>`,
        `    </td>`,
      ].join('\n')
    );
    while (cells.length < 3) {
      cells.push('    <td width="33%" valign="top"></td>');
    }
    rows.push(`  <tr>\n${cells.join('\n')}\n  </tr>`);
  }
  return `<table>\n${rows.join('\n')}\n</table>`;
}

function index(lang) {
  const cn = lang === 'zh';
  const prefix = cn ? '/zh' : '';
  const galleryUrl = withUtm(`${site}${prefix}${gallery}`);
  const apiUrl = withUtm(`${site}${prefix}${modelRoute}`);
  const pricingUrl = withUtm(`${site}${prefix}/pricing`);
  const title = cn ? 'Kling Image 4.0 提示词画廊' : 'Awesome Kling Image 4.0 Prompts';
  const promptSources = data.community.filter((item) => item.promptSource).length;

  const lead = cn
    ? `收录 **${data.featured.length} 条可在线复制完整 Prompt 的精选工作流** 与 **${data.examples.length} 条可灵官方全视觉案例**（全部内置本地 WebP 预览图），外加 ${data.community.length} 条 X 社区原帖（${promptSources} 条附作者原词）与 ${data.prompts.length} 条原创模板。`
    : `Visual gallery of **${data.featured.length} featured interactive workflows** and **${data.examples.length} official Kling Image 4.0 examples** with crisp local WebP thumbnails, plus ${data.community.length} creator threads on X (${promptSources} with original prompts) and ${data.prompts.length} reusable templates.`;

  const ctaBar = cn
    ? `**[在线提示词画廊](${galleryUrl})** · **[使用 Kling Image 4.0 API](${apiUrl})** · **[查看价格](${pricingUrl})** · **[API 文档](${docsUrl})** · **[English](./README.md)**`
    : `**[Live Prompt Gallery](${galleryUrl})** · **[Use Kling Image 4.0 API](${apiUrl})** · **[Pricing](${pricingUrl})** · **[API Docs](${docsUrl})** · **[简体中文](./README.zh-CN.md)**`;

  const catAnchors = Object.values(categories)
    .map((c) => `[${cn ? c[1] : c[0]}](#${cn ? c[3] : c[2]})`)
    .join(' · ');
  const anchorBar = cn
    ? `[精选工作流](#精选工作流) · ${catAnchors} · [社区原帖](#社区原帖-x) · [原创模板](TEMPLATES.md)`
    : `[Featured](#featured-workflows) · ${catAnchors} · [Community X Threads](#community-x-threads) · [Templates](TEMPLATES.md)`;

  // 1. Featured workflows 3-column grid (all 4 with thumbnails)
  const featuredCards = data.featured.map((item) => {
    const liveUrl = withUtm(`${site}${prefix}${detail}/${item.slug}`);
    return {
      href: liveUrl,
      img: `./assets/previews/${item.slug}.webp`,
      title: item.title[lang],
      line2: cn
        ? `可灵官方 · <a href="${escHtml(liveUrl)}">查看完整 Prompt</a>`
        : `Kling AI · <a href="${escHtml(liveUrl)}">Full prompt</a>`,
      sub: cn ? 'Kling Image 4.0 · BeatAPI 在线画廊' : 'Kling Image 4.0 · BeatAPI Live Gallery',
    };
  });

  // 2. Category sections — straight into 3-column visual card grids for all 50 official examples
  const categorySections = Object.entries(categories).map(([key, labels]) => {
    const label = cn ? labels[1] : labels[0];
    const list = data.examples.filter((item) => item.category === key);
    const cards = list.map((item) => {
      const caseHref = `./cases/${item.slug}.md`;
      const outCount = item.outputs.length;
      const refCount = item.references.length;
      const meta = cn
        ? `${outCount} 张出图${refCount ? ` · ${refCount} 张参考` : ''}`
        : `${outCount} output${outCount > 1 ? 's' : ''}${refCount ? ` · ${refCount} ref${refCount > 1 ? 's' : ''}` : ''}`;
      return {
        href: caseHref,
        img: `./assets/previews/${item.slug}.webp`,
        title: item.title[lang],
        line2: cn
          ? `可灵官方 · <a href="${caseHref}">查看案例</a> · <a href="${escHtml(item.source)}">指南原文</a>`
          : `Kling AI · <a href="${caseHref}">Case & outputs</a> · <a href="${escHtml(item.source)}">Guide</a>`,
        sub: `Kling Image 4.0 · ${meta}`,
      };
    });
    return `## ${label}\n\n${renderCardGrid(cards)}`;
  });

  // 3. Community X threads collapsed cleanly in <details> table
  const communityRows = data.community.map((item) => {
    const promptCell = item.promptSource
      ? `[${cn ? '原 Prompt' : 'Prompt'}](${item.promptSource})`
      : '—';
    const models = item.models?.length ? item.models.join(' / ') : 'Kling Image 4.0';
    return `| [${item.title[lang]}](${item.source}) | ${item.author} | ${promptCell} | ${models} |`;
  });
  const communityBlock = cn
    ? `<details>
<summary><strong>展开查看 ${data.community.length} 条 X 社区原帖与多模型对比（${promptSources} 条附作者 Prompt）</strong></summary>

| 案例 | 作者 | Prompt | 涉及模型 |
| :--- | :--- | :--- | :--- |
${communityRows.join('\n')}

</details>`
    : `<details>
<summary><strong>Browse ${data.community.length} community X threads & model comparisons (${promptSources} with original prompts)</strong></summary>

| Example | Creator | Prompt | Models |
| :--- | :--- | :--- | :--- |
${communityRows.join('\n')}

</details>`;

  const more = related
    .map(([name, route, repo]) => `- [${name}](${withUtm(`${site}${prefix}${route}`)}) · [GitHub](https://github.com/BeatAPI/${repo})`)
    .join('\n');

  return `<p align="center">
  <a href="${galleryUrl}">
    <img src="./assets/readme-hero.png" alt="${cn ? 'Kling Image 4.0 提示词画廊封面' : 'Kling Image 4.0 Prompt Gallery by BeatAPI'}" width="100%" />
  </a>
</p>

# ${title}

${lead}

${ctaBar}

${anchorBar}

## ${cn ? '精选工作流' : 'Featured workflows'}

${renderCardGrid(featuredCards)}

${categorySections.join('\n\n')}

## ${cn ? '社区原帖 (X)' : 'Community X Threads'}

${communityBlock}

> ${cn ? '另附' : 'Also included:'} **[${cn ? `${data.prompts.length} 条原创提示词模板` : `${data.prompts.length} reusable prompt templates`}](TEMPLATES.md)** · **[${cn ? '提交新案例' : 'Contribute a case'}](https://github.com/BeatAPI/awesome-kling-image-4-0-prompts/issues/new?template=prompt.yml)**

## ${cn ? '更多 BeatAPI 提示词画廊' : 'More BeatAPI Prompt Galleries'}

${more}

## ${cn ? '来源与许可' : 'Sources & License'}

${cn ? '官方案例的提示词、输入图与输出图归可灵（Kling AI）所有，预览缩略图仅用于目录索引，点击卡片可查看原始出处。原创提示词模板遵循 CC BY 4.0。' : 'Official prompts, reference inputs, and outputs belong to Kling AI; local WebP thumbnails serve as lightweight index previews linking back to the official guide. Original templates are licensed under CC BY 4.0.'} [${cn ? '可灵官方指南' : 'Kling AI guide'}](${official}) · [CC BY 4.0](LICENSE.md) · [data/catalog.json](data/catalog.json).`;
}

function casePage(item) {
  const siteLink = `[Browse the BeatAPI gallery](${withUtm(`${site}${gallery}`)})`;
  const apiLink = `[Kling Image 4.0 API](${withUtm(`${site}${modelRoute}`)})`;
  const header = `# ${item.title.en}\n\n${item.title.zh} · ${item.title.ja}\n\n${siteLink} · ${apiLink} · [All cases](../README.md)`;
  const media = (urls, prefix) => urls.map((url, i) => `- [${prefix} ${i + 1}](${url})`).join('\n');
  if (item.itemType === 'example') {
    const previewImg = `\n\n<img src="../assets/previews/${item.slug}.webp" alt="${escHtml(item.title.en)}" width="640" />`;
    const references = item.references.length ? `\n\n## Reference inputs\n\n${media(item.references, 'Reference')}` : '';
    return `${header}\n\nKling Image 4.0 · Official example published by Kling AI${previewImg}\n\n[Read the original prompt in the Kling AI guide](${item.source})\n\n## Published outputs\n\n${media(item.outputs, 'Output')}${references}`;
  }
  const settings = Object.entries(item.settings).map(([key, value]) => `- \`${key}\` · ${value}`).join('\n');
  const references = item.referenceIds.length
    ? `\n\n## Reference inputs to provide\n\n${item.referenceIds.map((id, i) => `- \`@image_${i + 1}\` · ${id.replaceAll('-', ' ')}`).join('\n')}`
    : '';
  return `${header}\n\nKling Image 4.0 · Original prompt template · Awaiting generation tests\n\n## Prompt\n\n\`\`\`text\n${item.prompt}\n\`\`\`\n\n## Suggested settings\n\n${settings}${references}`;
}

if (!check) mkdirSync(join(root, 'cases'), { recursive: true });
const enReadme = index('en');
const zhReadme = index('zh');
output('README.md', enReadme);
output('README.zh-CN.md', zhReadme);
output('TEMPLATES.md', `# Original prompt templates\n\nThese templates include suggested settings and are awaiting generation tests.\n\n${data.prompts.map((item) => `- [${item.title.en}](cases/${item.slug}.md)`).join('\n')}`);
for (const item of items) output(`cases/${item.slug}.md`, casePage(item));
require(readdirSync(join(root, 'cases')).filter((file) => file.endsWith('.md')).length === items.length, 'Unexpected case files');

// Strict external hostname & BeatAPI route allowlist validation
const allowedHosts = new Set([
  'beatapi.io',
  'docs.beatapi.io',
  'cdn.beatapi.io',
  'github.com',
  'kling.ai',
  'x.com',
]);
for (const [label, txt] of [
  ['README.md', enReadme],
  ['README.zh-CN.md', zhReadme],
  ['data/catalog.json', JSON.stringify(data)],
]) {
  for (const match of txt.matchAll(/https:\/\/[^\s"'<>)\]]+/g)) {
    const parsed = new URL(match[0]);
    const okHost = allowedHosts.has(parsed.hostname) || parsed.hostname.endsWith('.klingai-cdn-aws.com');
    require(okHost, `Disallowed host ${parsed.hostname} found in ${label}`);
    if (parsed.hostname === 'beatapi.io') {
      require(
        parsed.pathname !== '/' + 'docs' && parsed.pathname !== '/' + 'prompts',
        `Redirecting beatapi.io route ${parsed.pathname} found in ${label}`
      );
    }
  }
}

console.log(`Validated ${data.featured.length} featured + ${data.examples.length} official visual examples (${data.community.length} community threads, ${data.prompts.length} templates).`);
