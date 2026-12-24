// Isolate the real React routes from Firebase for repeatable layout checks.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const server = await createServer({ server: { host: '127.0.0.1', port: 5187, strictPort: true } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light' });
  page.setDefaultTimeout(12000);
  page.on('pageerror', err => console.error(err.message));
  await page.route('**/*', route => {
    const { hostname, pathname } = new URL(route.request().url());
    if (hostname !== '127.0.0.1') return route.abort();
    const js = body => route.fulfill({ contentType: 'application/javascript', body });
    if (pathname.endsWith('/context/AuthContext.jsx')) return js(`
      export const AuthProvider = ({children}) => children;
      export const useAuth = () => ({currentUser:user});
      const user = {async getIdToken(force) {if (force) window.refreshed = true;}, uid:'fixture', email:'test@example.org', displayName:'Sam'};
    `);
    if (pathname.endsWith('/firebase/leetcodeSync.js')) return js('export function syncLeetCodeSubmissions(){}');
    if (pathname.endsWith('/firebase/services.js')) return js(`
      export async function getUserPreferences(){return {dailyGoal:4}}
      export async function getUserNotes(){return []}
      export async function getUserProblems(){return [{
        id:'1', title:'Longest Consecutive Sequence', topic:'Array', platform:'LeetCode',
        status:'Revision', difficulty:'Medium', isFavourite:true, revisionCount:0, createdAt:new Date()
      }]}
      export async function addProblem(uid, data){return {...data,id:'2',revisionCount:0}} export function updateProblemStatus(){} export function deleteProblem(){}
      export function updateUserPreferences(){} export async function markRevision(uid, problem, rating){
        if (!window.refreshed) throw Object.assign(new Error('Expired session'),{code:'permission-denied'});
        if (rating === 'Done') return {status:'Solved',revisionCount:problem.revisionCount+1};
        return {confidence:rating,reviewDays:3,lastRevised:new Date(),revisionCount:problem.revisionCount+1};
      }
      export function addNote(){} export function updateNote(){} export function deleteNote(){}
    `);
    return route.continue();
  });

  async function visit(path, selector) {
    await page.goto('http://127.0.0.1:5187' + path);
    await page.locator(selector).first().waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      path + ' overflows at ' + page.viewportSize().width);
  }
  async function checkPalette(theme) {
    await page.locator('html[data-theme="' + theme + '"]').waitFor();
    const colors = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ['--bg-primary','--bg-secondary','--text-primary','--accent-primary'].map(
        key => style.getPropertyValue(key).trim()
      );
    });
    assert.deepEqual(colors, theme === 'dark'
      ? ['#09090b','#141416','#fafafa','#34d399']
      : ['#f1f5f9','#ffffff','#0f172a','#047857']);
  }

  for (const width of [320, 390, 600, 844, 1440]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 672 });
    await visit('/login', '.auth-card');
    await checkPalette('light');
    for (const mode of ['login', 'signup']) {
      if (mode === 'signup') await page.getByText('Sign up here').click();
      const toggle = page.locator('.auth-theme');
      const button = await toggle.boundingBox();
      const card = await page.locator('.auth-card').boundingBox();
      assert.ok(button.height >= 44 && button.y + button.height <= card.y, mode + ' overlap at ' + width);
      await toggle.click();
      await checkPalette(mode === 'login' ? 'dark' : 'light');
    }
    // Exercise the dark workspace on both mobile and desktop, including reloads.
    const dark = width === 390 || width === 1440;
    if (dark) await page.locator('.auth-theme').click();
    await checkPalette(dark ? 'dark' : 'light');
    await visit('/', '.focus-panel');
    await checkPalette(dark ? 'dark' : 'light');
    if (dark) {
      const surface = await page.locator('.bento-stat').first().evaluate(el => getComputedStyle(el).backgroundColor);
      assert.equal(surface, 'rgba(20, 20, 22, 0.9)');
    }
    await page.getByText('Compare weeks').click();
    await page.keyboard.press('Control+k');
    await page.getByLabel('Find an action').fill('search');
    await page.keyboard.press('Enter');
    await page.locator('input[aria-label="Search problems"]:focus').waitFor();
    for (const path of ['/problems','/revisions','/favourites']) {
      await visit(path, '.table-row');
      const bounds = await page.locator('.table-row').first().boundingBox();
      assert.ok(bounds.x + bounds.width <= width + 1, path + ' clipped at ' + width);
    }
    await visit('/revisions', '.table-row');
    const add = page.getByRole('button', {name:'Add revision', exact:true});
    await add.click();
    await page.getByText('New problem', {exact:true}).click();
    await page.locator('input[name=title]').fill('Valid Sudoku');
    await page.getByText('Save revision', {exact:true}).click();
    const sudoku = page.locator('.table-row').filter({hasText:'Valid Sudoku'});
    await sudoku.getByText(/Good · 3d/).click();
    await page.getByRole('button', {name:/Upcoming · 1/}).click();
    await sudoku.getByText(/Reviews 1/).waitFor();
    await sudoku.getByText('Done', {exact:true}).click();
    await sudoku.waitFor({state:'detached'});
    await add.click();
    await page.getByLabel('Existing problem').selectOption('2');
    await page.getByText('Add to today').click();
    await sudoku.getByText(/Good · 3d/).waitFor();
    if (width <= 700) {
      await page.locator('.bottom-nav').getByLabel('Add problem').click();
      await page.getByText('Add New Problem').waitFor();
      await page.getByLabel('Close problem editor').click();
      await page.getByText('More', {exact:true}).click();
      await page.locator('.commands').getByText('Create note').click();
      await page.locator('[aria-label="Note editor"]').waitFor();
    }
    await visit('/notes', 'h2');
    await visit('/settings', 'h2');
    await visit('/about-developer', '.developer-hero');
    if (dark) {
      await visit('/login', '.auth-theme');
      await page.locator('.auth-theme').click();
      await checkPalette('light');
    }
    console.log('Layout passed at', width, dark ? 'dark' : 'light');
  }
} finally {
  await browser?.close();
  await server.close();
}
