// 포트폴리오 HTML의 카드(#c1~#c6)를 PNG로 저장한다.
// 사용법: node src/render.js  (kmong-portfolio 폴더에서 실행)
const path = require('path');
const { chromium } = require('playwright');

const NAMES = {
  c1: '01_대표이미지_구글시트_업무자동화',
  c2: '02_대표이미지_견적서_자동발행',
  c3: '03_작업예시_데이터정리_전후비교',
  c4: '04_작업예시_자동집계_메일발송',
  c5: '05_견적서_기능상세',
  c6: '06_진행절차_패키지',
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.resolve(__dirname, 'portfolio.html'));
  await page.evaluate(() => document.fonts.ready);
  for (const [id, name] of Object.entries(NAMES)) {
    const out = path.resolve(__dirname, '..', 'images', name + '.png');
    await page.locator('#' + id).screenshot({ path: out });
    console.log('saved', out);
  }
  await browser.close();
})();
