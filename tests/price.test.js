'use strict';

/**
 * 售價檢查：每個劇本頁的遊戲資訊卡都要有售價，金額要和 scripts.js 的 time 對得上，場地費寫法全站一致；
 * 主持人頁的常見問題寫同一套價格，「立即訂位」一律連到 LINE 官方帳號；首頁的價格篩選用同一套規則。
 *
 * 跑法：node tests/price.test.js
 * 零相依，不需要 npm install。改價時：先改下面的 priceOf／VENUE，再把頁面改到全部通過。
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
global.window = {};
global.document = { getElementById: () => null, addEventListener() {}, readyState: 'complete' };
require(path.join(root, 'scripts.js'));

// 每人售價（2026-12-25 店家定價）：4 小時以內 400、5 小時以內 450（剛好 5 小時算 450）、超過 5 小時 500
const priceOf = hours => (hours <= 4 ? 400 : hours <= 5 ? 450 : 500);
const VENUE = '場地費（每人）：南港 +0 元，台北車站、新竹交大 +50 元';
const LINE_OA = 'https://line.me/R/ti/p/@825gdzws';

let pass = 0;
const failures = [];

function check(label, ok) {
  if (ok) pass += 1; else failures.push(label);
  if (!ok) console.log('  ❌ ' + label);
}

for (const s of window.SCRIPTS) {
  const file = path.join(root, s.file);
  if (!fs.existsSync(file)) { check(`${s.file}：找不到頁面`, false); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const expected = priceOf(s.time);
  const prices = [...html.matchAll(/data-price="(\d+)">每人 NT\$(\d+)</g)];
  check(`${s.file}：售價應為每人 NT$${expected}（時長 ${s.time} 小時），而且只出現一次`,
    prices.length === 1 && Number(prices[0][1]) === expected && Number(prices[0][2]) === expected);
  check(`${s.file}：有寫場地費`, html.split(VENUE).length === 2);
}

const host = fs.readFileSync(path.join(root, '主持人資訊.html'), 'utf8');
check('主持人資訊.html：常見問題的價格和劇本頁一致',
  host.includes('4 小時以內 NT$400、5 小時以內 NT$450、超過 5 小時 NT$500') && host.includes(VENUE) && !/一律\s*500/.test(host));
const booking = [...host.matchAll(/<a href="([^"]+)"[^>]*>立即訂位<\/a>/g)].map(m => m[1]);
check('主持人資訊.html：「立即訂位」都連到 LINE 官方帳號',
  booking.length > 0 && booking.every(href => href === LINE_OA));

// 首頁的價格篩選：規則和上面的 priceOf 相同，按鈕與隱藏選單剛好是實際用到的金額
const home = new Function('document', 'window',
  `${fs.readFileSync(path.join(root, 'scripts-data.js'), 'utf8')}; return { priceOf, scripts };`)(document, window);
check('scripts-data.js：首頁篩選的價格規則和劇本頁一致',
  [3, 4, 4.5, 5, 5.5, 7].every(h => home.priceOf(h) === priceOf(h)) && home.scripts.every(s => s.price === priceOf(s.time)));
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const inUse = [...new Set(window.SCRIPTS.map(s => priceOf(s.time)))].sort().join('／');
const amounts = found => [...found].map(m => (m[1] === m[2] ? m[1] : '不一致')).join('／');
check(`index.html：價格篩選的按鈕剛好是 ${inUse}`,
  amounts(index.matchAll(/data-filter="price" data-value="(\d+)">(\d+)元</g)) === inUse);
check(`index.html：價格篩選的隱藏選單剛好是 ${inUse}`,
  amounts(((index.split('id="priceFilter"')[1] || '').split('</select>')[0]).matchAll(/<option value="(\d+)">(\d+)元</g)) === inUse);

console.log(`  ${failures.length ? '❌' : '✅'} ${window.SCRIPTS.length} 個劇本頁的售價、主持人頁的價格與訂位按鈕、首頁價格篩選（${pass} 項通過${failures.length ? `，${failures.length} 項失敗` : ''}）`);
if (failures.length) process.exit(1);
