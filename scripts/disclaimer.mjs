import {existsSync} from 'node:fs';
import {check,json,read} from './checks.mjs';

const open = '<!-- market-disclaimer -->';
const close = '<!-- /market-disclaimer -->';
const block = /<!-- market-disclaimer -->[\s\S]*?<!-- \/market-disclaimer -->/g;
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function formatNotice(settings,publishedAt,timeZone,markdown,html) {
  const md = markdown.replace(/\n\n<!-- market-disclaimer -->[\s\S]*?<!-- \/market-disclaimer -->/g,'');
  const page = html.replace(block,'');
  if (!settings.enabled) return {markdown:md,html:page};
  const match = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.exec(publishedAt);
  check(match && Number.isFinite(Date.parse(publishedAt)) &&
    new Date(match[1]).toISOString().slice(0,10) === match[1], 'Invalid selected.published_at');
  check(timeZone && settings.heading?.includes('{date}') && settings.body?.trim(),'Invalid writing settings');
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone}).format(Date.parse(publishedAt)).replaceAll('-','.');
  const heading = settings.heading.replace('{date}',date);
  const body = settings.body;
  const title = /^# [^\r\n]+/m;
  const h1 = /<h1\b[^>]*>[\s\S]*?<\/h1>/i;
  check(title.test(md) && h1.test(page),'Expected # title in final.md and h1 in index.html');
  const note = '<aside aria-label="투자 안내" style="margin:16px 0 24px;padding:14px 18px;border-radius:8px;background:#f5f6f8;color:#475569;font-size:14px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere">'
    + '<strong style="display:block;margin-bottom:4px;color:#334155">'+escape(heading)+'</strong>'
    + escape(body)+'</aside>';
  return {
    markdown:md.replace(title,t=>t+'\n\n'+open+'\n\n> **'+heading+'**\n>\n> '+body+'\n\n'+close),
    html:page.replace(h1,t=>t+open+note+close)
  };
}

// Drafts and research stay untouched. Both final files are locked after formatting.
export function packageNotice(dir,base,profile) {
  const file = dir+'/writing.json';
  if (!existsSync(file)) return {};
  const settings = (profile ?? json(file)).disclaimer;
  if (!settings) return {};
  const md = base+'/final.md', html = base+'/index.html';
  // Earlier GitHub-only packages used a plain notice without boundary comments.
  const oldMd = read(md), oldHtml = read(html);
  const legacy = settings.body && !oldMd.includes(open) && !oldHtml.includes(open)
    && oldMd.includes(settings.body) && oldHtml.includes(escape(settings.body));
  const cleanHtml = legacy ? oldHtml.replace(/(<h1\b[^>]*>[\s\S]*?<\/h1>)\s*<aside\b[^>]*>([\s\S]*?)<\/aside>/i,
    (all,title,body)=>body.includes(escape(settings.body))?title:all) : oldHtml;
  const cleanMd = legacy ? oldMd.replace(/^(# [^\n]+\n\n)(?:\*\*)?\d{4}\.\d{2}\.\d{2} [^\n]+\n\n([^\n]+)\n\n/,
    (all,title,body)=>body===settings.body?title:all) : oldMd;
  check(!legacy || (!cleanHtml.includes(escape(settings.body)) && !cleanMd.includes(settings.body)), 'Ambiguous legacy disclaimer');
  const result = formatNotice(settings,json(base+'/candidates.json').selected?.published_at,
    json(dir+'/market.json').timezone,cleanMd,cleanHtml);
  return {[md]:result.markdown,[html]:result.html};
}
