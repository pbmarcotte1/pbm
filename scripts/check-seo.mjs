import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const canonical = 'https://patrickmarcotte.com/';
const base = process.env.SITE_URL;
const root = new URL('../', import.meta.url);
const questions = JSON.parse(await readFile(new URL('src/data/questions.json', root), 'utf8'));
const organizations = JSON.parse(await readFile(new URL('src/data/organizations.json', root), 'utf8'));
const writingFiles = await readdir(new URL('src/pages/writing/', root)).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
const writingPaths = writingFiles.filter(file => file.endsWith('.md')).map(file => `writing/${file.slice(0, -3)}`);
const decode = text => text.replace(/&nbsp;|&#160;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const normalize = text => text.replace(/\s+/g, ' ').trim();
const staticText = html => normalize(decode(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, '')));

async function resource(path, expectedType, userAgent) {
  if (!base) return readFile(new URL(`dist/${path || 'index.html'}`, root));
  const response = await fetch(new URL(path, `${base.replace(/\/$/, '')}/`), {
    redirect: 'manual',
    headers: {
      'Cache-Control': 'no-cache',
      ...(userAgent ? { 'User-Agent': userAgent } : {}),
    },
    signal: AbortSignal.timeout(30_000),
  });
  assert.equal(response.status, 200, `${path || '/'} status (${userAgent || 'default'})`);
  assert(response.headers.get('content-type')?.includes(expectedType), `${path} content type`);
  assert(!/noindex|none/i.test(response.headers.get('x-robots-tag') || ''), `${path} X-Robots-Tag`);
  return Buffer.from(await response.arrayBuffer());
}

const html = (await resource('', 'text/html')).toString();
function meta(name) {
  const tag = [...html.matchAll(/<meta\s[^>]*>/g)]
    .map(match => match[0])
    .find(tag => tag.includes(`name="${name}"`) || tag.includes(`property="${name}"`));
  assert(tag, `Missing ${name} metadata`);
  return tag.match(/content="([^"]*)"/)?.[1];
}
assert(html.includes(`<link rel="canonical" href="${canonical}"`));
assert.match(html, /<title>Patrick Marcotte[^<]*Lessi<\/title>/);
assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1);
assert(meta('description').includes('Patrick Marcotte'));
assert.equal(meta('og:url'), canonical);
assert(!/noindex|nofollow|none/i.test(meta('robots')));
assert(!/<meta[^>]+(?:name="(?:googlebot|bingbot)"[^>]+content="[^"]*(?:noindex|none)|content="[^"]*(?:noindex|none)[^"]*"[^>]+name="(?:googlebot|bingbot)")/i.test(html));
assert(html.includes('I co-founded it and serve as CEO.'), 'Core content must be in initial HTML');
assert(!html.includes('Why did you leave Voyager Sopris?'));
const visible = staticText(html);
assert(visible.includes('I believe in learning through hands-on experience, and I occasionally write and present about what I’m learning.'));
assert(visible.includes('St. Paul, MN, USA'));
assert(visible.includes('My first jobs after college'));
assert(!/wound down the consulting practice|2020–2026/.test(visible), 'Dirigo remains active since 2019');
assert(visible.includes('I took the LSAT') && visible.includes('also took the GRE'));
assert(visible.indexOf('Co-founder and CEO of Lessi') < visible.indexOf('I figure out what students and educators need'), 'Opening order');
for (const [id, text] of [
  ['tl-0', '2019–present'],
  ['tl-1', 'Chief Operating Officer'],
  ['tl-2', 'Senior Director of Implementation'],
  ['tl-2', 'Vice President of Research and Development'],
  ['tl-2', 'December 2017'],
  ['tl-2', 'November 2019'],
  ['tl-2', 'Dec 2013–Dec 2019'],
  ['tl-2', 'tenure ended December 2019'],
  ['tl-2', 'January 2020'],
  ['tl-3', 'Headsprout'],
  ['tl-4', 'My first jobs after college'],
]) {
  const detail = html.match(new RegExp(`<details[^>]*id="${id}"[^>]*>([\\s\\S]*?)</details>`));
  assert(detail && staticText(detail[1]).includes(text), `${id}: ${text} in static, expandable HTML`);
}
for (const url of ['https://dirigoinsights.com', 'https://lessi.ai', 'https://copyline.io', 'https://chartpeople.com', 'https://www.linkedin.com/in/patrick-b-marcotte/']) {
  assert(html.includes(`href="${url}"`), `Visible venture/identity link: ${url}`);
}
for (const { question, paragraphs, sources = [] } of questions) {
  const detail = [...html.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/g)].find(match => staticText(match[1]).includes(question));
  assert(detail, `Static FAQ: ${question}`);
  for (const paragraph of paragraphs) assert(staticText(detail[1]).includes(normalize(paragraph)), `Static answer: ${question}`);
  for (const { url } of sources) assert(detail[1].includes(`href="${url}"`), `Static FAQ citation: ${url}`);
}

const schemaMatch = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
assert(schemaMatch, 'Static JSON-LD');
const schema = JSON.parse(schemaMatch[1]);
const person = schema.find(item => item['@type'] === 'Person');
const profile = schema.find(item => item['@type'] === 'ProfilePage');
const faq = schema.find(item => item['@type'] === 'FAQPage');
assert.equal(person.name, 'Patrick Marcotte');
assert.equal(person.url, canonical);
assert.equal(profile.url, canonical);
assert.equal(profile.mainEntity['@id'], person['@id']);
assert.equal(person.mainEntityOfPage['@id'], profile['@id']);
assert.deepEqual(person.sameAs, ['https://www.linkedin.com/in/patrick-b-marcotte/']);
assert.deepEqual(person.worksFor.map(org => org['@id']), [`${canonical}#lessi`, `${canonical}#dirigo`]);
assert.equal(person.affiliation['@type'], 'OrganizationRole');
assert.equal(person.affiliation.startDate, '2019');
assert.equal(person.affiliation.affiliation['@id'], `${canonical}#global-schools-group`);
assert.equal(person.hasCredential.length, 2, 'Degrees only; no invented executive-education credential');
for (const org of organizations) assert.deepEqual(schema.find(item => item['@id'] === org['@id']), org);
assert.equal(schema.find(item => item['@id'] === `${canonical}#dirigo`).foundingDate, '2019');
assert(!('dissolutionDate' in schema.find(item => item['@id'] === `${canonical}#dirigo`)));
assert.equal(schema.find(item => item['@id'] === `${canonical}#copyline`).creator['@id'], `${canonical}#dirigo`);
const ids = schema.filter(item => item['@id']).map(item => item['@id']);
assert.equal(new Set(ids).size, ids.length, 'Distinct entity identities');
function checkReferences(node) {
  if (!node || typeof node !== 'object') return;
  if (node['@id']) assert(ids.includes(node['@id']), `Resolved identity: ${node['@id']}`);
  for (const value of Object.values(node)) checkReferences(value);
}
checkReferences(schema);
assert.deepEqual(faq.mainEntity, questions.map(({ question, paragraphs }) => ({
  '@type': 'Question', name: question,
  acceptedAnswer: { '@type': 'Answer', text: paragraphs.join(' ') },
})));

const image = new URL(meta('og:image'));
assert.equal(image.origin, new URL(canonical).origin);
assert.equal(meta('twitter:image'), image.href);
assert.equal(person.image, image.href);
const jpeg = await resource(image.pathname.slice(1), 'image/jpeg');
assert.equal(jpeg.subarray(0, 3).toString('hex'), 'ffd8ff', 'Social image is a real JPEG');

const robots = (await resource('robots.txt', 'text/plain')).toString();
assert.match(robots, /^User-agent: \*$/m);
assert.match(robots, /^Allow: \/$/m);
assert(!/^Disallow:\s*\S/m.test(robots));
assert(robots.includes(`Sitemap: ${canonical}sitemap.xml`));
const sitemap = (await resource('sitemap.xml', 'xml')).toString();
assert(sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => decode(match[1])).sort(), [canonical, ...writingPaths.map(path => new URL(path, canonical).href)].sort());
assert(!sitemap.includes('<lastmod>'), 'No fabricated modification dates');
assert.equal(html.includes('id="writing"'), writingPaths.length > 0, 'No empty writing section');
for (const path of writingPaths) {
  const articleHtml = (await resource(base ? path : `${path}/index.html`, 'text/html')).toString();
  const url = new URL(path, canonical).href;
  assert(articleHtml.includes(`<link rel="canonical" href="${url}"`));
  assert(html.includes(`href="/${path}"`), 'Writing linked from homepage');
  assert.equal((articleHtml.match(/<h1(?:\s|>)/g) || []).length, 1);
  assert(articleHtml.includes('property="og:type" content="article"'));
  const articleSchema = JSON.parse(articleHtml.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
  assert.equal(articleSchema['@type'], 'Article');
  assert.equal(articleSchema.url, url);
  assert.equal(articleSchema.author['@id'], person['@id']);
  assert(articleHtml.includes(`datetime="${articleSchema.datePublished}"`));
}

if (base) {
  for (const bot of ['Googlebot', 'bingbot', 'OAI-SearchBot', 'ChatGPT-User']) {
    const botHtml = (await resource('', 'text/html', bot)).toString();
    assert(botHtml.includes('I co-founded it and serve as CEO.'), `${bot}: no challenge page`);
  }
}
console.log(`PASS SEO checks (${base || 'dist/'}): canonical, metadata, static career/FAQ content and citations, Person/ProfilePage and venture identities, credentials, FAQ parity, social image, robots, sitemap, writing discovery${base ? ', and bot-user-agent probes' : ''}.`);
console.log('These checks verify technical access and configuration, not search-engine index inclusion.');
