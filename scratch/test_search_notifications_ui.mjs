import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DEBUG_PORT = 9223;
const PREVIEW_PORT = 4174;
const TARGET_URL = `http://localhost:${PREVIEW_PORT}/restaurant-web-demo/`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve(JSON.parse(data)));
      })
      .on('error', reject);
  });
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        const { resolve, reject } = this.callbacks.get(msg.id);
        this.callbacks.delete(msg.id);
        if (msg.error) {
          reject(new Error(msg.error.message));
        } else {
          resolve(msg.result);
        }
      }
    };
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
    }
  }
}

async function runBrowserQa() {
  let passed = 0;
  let failed = 0;
  const assert = (cond, label, detail = '') => {
    if (cond) {
      passed++;
      console.log(`[PASS] ${label}`);
    } else {
      failed++;
      console.error(`[FAIL] ${label}${detail ? ' -> ' + detail : ''}`);
    }
  };

  console.log(`Starting preview server on port ${PREVIEW_PORT}...`);
  const previewProcess = spawn('npx.cmd', ['vite', 'preview', '--port', String(PREVIEW_PORT)], {
    shell: true,
    stdio: 'ignore',
  });
  await sleep(2500);

  console.log('Launching headless Chrome...');
  const chromeProcess = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${DEBUG_PORT}`,
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--window-size=1280,900',
      TARGET_URL,
    ],
    { stdio: 'ignore' }
  );

  let versionInfo;
  for (let i = 0; i < 30; i++) {
    try {
      versionInfo = await getJson(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      break;
    } catch {
      await sleep(300);
    }
  }

  const client = new CdpClient(versionInfo.webSocketDebuggerUrl);
  await client.connect();

  const { targetId } = await client.send('Target.createTarget', { url: 'about:blank' });
  const targets = await getJson(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
  const pageTarget = targets.find((t) => t.id === targetId) || targets[0];

  const pageClient = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await pageClient.connect();

  await pageClient.send('Page.enable');
  await pageClient.send('Runtime.enable');

  const evalJs = async (expression) => {
    const res = await pageClient.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Runtime evaluation error');
    }
    return res.result.value;
  };

  const setViewport = async (w, h, mobile = true) => {
    await pageClient.send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: 2,
      mobile,
      fitWindow: false,
    });
  };

  const saveScreenshot = async (filename) => {
    const shot = await pageClient.send('Page.captureScreenshot', { format: 'png' });
    const fullPath = path.join('./design/screenshots', filename);
    fs.writeFileSync(fullPath, Buffer.from(shot.data, 'base64'));
    console.log(`[SAVED SCREENSHOT] ${filename}`);
  };

  const setInputValue = async (selector, value) => {
    await evalJs(`
      (() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        if (!input) return false;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, ${JSON.stringify(value)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()
    `);
  };

  try {
    await setViewport(390, 844, true);
    await pageClient.send('Page.navigate', { url: TARGET_URL });
    await sleep(1400);

    // -------------------------------------------------------------------------
    // 1. Arabic RTL + Light Theme: Header Badge & Order Search Flow
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        localStorage.clear();
        localStorage.setItem('app_language', 'ar');
        localStorage.setItem('app_theme', 'light');
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1200);

    const initialBadge = await evalJs(`
      (() => {
        const badge = document.querySelector('#header-notifications-btn .notification-count-badge');
        return {
          badgeText: badge ? badge.textContent.trim() : null,
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
        };
      })()
    `);
    assert(
      initialBadge.badgeText === '5' && initialBadge.scrollW <= 390,
      'Arabic Light: Header bell displays live unread badge (5) with zero horizontal overflow',
      JSON.stringify(initialBadge)
    );

    // Open Order Search Dialog from TopHeader
    await evalJs(`document.getElementById('header-search-btn')?.click()`);
    await sleep(400);

    const searchOpened = await evalJs(`
      (() => {
        const dlg = document.getElementById('order-search-dialog');
        const rect = dlg ? dlg.getBoundingClientRect() : null;
        const cards = document.querySelectorAll('.order-search-result-card').length;
        return {
          open: Boolean(dlg && dlg.open),
          cards,
          width: rect ? Math.round(rect.width) : 0,
          left: rect ? Math.round(rect.left) : -1,
          right: rect ? Math.round(rect.right) : -1,
        };
      })()
    `);
    assert(
      searchOpened.open &&
        searchOpened.cards === 10 &&
        searchOpened.width <= 390 &&
        searchOpened.left >= 0 &&
        searchOpened.right <= 390,
      'Arabic Light: OrderSearchDialog opens natively as modal showing all 10 orders within 390px bounds',
      JSON.stringify(searchOpened)
    );

    // Search by last 4 digits of InstaPay reference (9281 -> #1044)
    await setInputValue('#order-search-dialog .order-search-input', '9281');
    await sleep(250);
    await saveScreenshot('feature1-search-ar-light.png');

    const refMatch = await evalJs(`
      (() => {
        const cards = Array.from(document.querySelectorAll('.order-search-result-card'));
        return {
          count: cards.length,
          firstText: cards[0] ? cards[0].textContent : '',
          hasHighlightedRef: Boolean(document.querySelector('.search-ref-chip.highlighted')),
        };
      })()
    `);
    assert(
      refMatch.count === 1 &&
        refMatch.firstText.includes('#1044') &&
        refMatch.hasHighlightedRef,
      'Order search finds #1044 by InstaPay ref tail (9281) and highlights full reference',
      JSON.stringify(refMatch)
    );

    // Click result -> closes search dialog and opens SummaryModal for #1044
    await evalJs(`document.querySelector('.order-search-result-card')?.click()`);
    await sleep(350);

    const jumpedFromSearch = await evalJs(`
      (() => {
        const dlg = document.getElementById('order-search-dialog');
        const modalOrderNum = document.querySelector('.summary-modal .modal-order-number')?.textContent?.trim();
        return {
          searchClosed: Boolean(dlg && !dlg.open),
          modalOrderNum,
        };
      })()
    `);
    assert(
      jumpedFromSearch.searchClosed && jumpedFromSearch.modalOrderNum === '#1044',
      'Clicking search result closes search modal and opens SummaryModal for #1044',
      JSON.stringify(jumpedFromSearch)
    );

    // Close SummaryModal
    await evalJs(`document.querySelector('.summary-modal .modal-close-btn')?.click()`);
    await sleep(300);

    // -------------------------------------------------------------------------
    // 2. Cross-tab Notifications Center from Menu Screen (Arabic RTL + Light)
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        const navBtns = Array.from(document.querySelectorAll('.bottom-nav-item, .nav-item'));
        const menuBtn = navBtns.find(b => b.textContent.includes('القائمة'));
        if (menuBtn) menuBtn.click();
      })()
    `);
    await sleep(350);

    await evalJs(`document.getElementById('header-notifications-btn')?.click()`);
    await sleep(400);
    await saveScreenshot('feature1-notifications-ar-light.png');

    const notifOpened = await evalJs(`
      (() => {
        const dlg = document.getElementById('notifications-center-dialog');
        const rect = dlg ? dlg.getBoundingClientRect() : null;
        const cards = document.querySelectorAll('.notification-card').length;
        const unreadCards = document.querySelectorAll('.notification-card.unread').length;
        return {
          open: Boolean(dlg && dlg.open),
          cards,
          unreadCards,
          width: rect ? Math.round(rect.width) : 0,
        };
      })()
    `);
    assert(
      notifOpened.open &&
        notifOpened.cards === 5 &&
        notifOpened.unreadCards === 5 &&
        notifOpened.width <= 390,
      'NotificationsCenterDialog opens from Menu tab with 5 live unread alerts inside 390px viewport',
      JSON.stringify(notifOpened)
    );

    // Click first notification (#1044 pending payment) -> jumps to Orders tab, opens #1044, decrements badge to 4
    await evalJs(`document.querySelector('.notification-card')?.click()`);
    await sleep(400);

    const afterNotifClick = await evalJs(`
      (() => {
        const badge = document.querySelector('#header-notifications-btn .notification-count-badge')?.textContent?.trim();
        const modalOrderNum = document.querySelector('.summary-modal .modal-order-number')?.textContent?.trim();
        return { badge, modalOrderNum };
      })()
    `);
    assert(
      afterNotifClick.badge === '4' && afterNotifClick.modalOrderNum === '#1044',
      'Clicking notification switches to Orders, opens #1044 SummaryModal, and decrements unread badge to 4',
      JSON.stringify(afterNotifClick)
    );

    // Close modal, re-open notifications, test "Mark all read"
    await evalJs(`document.querySelector('.summary-modal .modal-close-btn')?.click()`);
    await sleep(250);
    await evalJs(`document.getElementById('header-notifications-btn')?.click()`);
    await sleep(350);
    await evalJs(`document.getElementById('btn-mark-all-notifications-read')?.click()`);
    await sleep(300);

    const afterMarkAll = await evalJs(`
      (() => {
        const badge = document.querySelector('#header-notifications-btn .notification-count-badge');
        const unreadCards = document.querySelectorAll('.notification-card.unread').length;
        return { hasBadge: Boolean(badge), unreadCards };
      })()
    `);
    assert(
      !afterMarkAll.hasBadge && afterMarkAll.unreadCards === 0,
      'Mark all read clears unread states and hides header unread badge',
      JSON.stringify(afterMarkAll)
    );

    // Close notifications
    await evalJs(`document.querySelector('#notifications-center-dialog .notifications-close-btn')?.click()`);
    await sleep(250);

    // -------------------------------------------------------------------------
    // 3. Arabic RTL + Dark Theme Screenshots & Overflow Check
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        localStorage.removeItem('restaurant_read_notifications_v1');
        localStorage.setItem('app_theme', 'dark');
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1100);

    await evalJs(`document.getElementById('header-search-btn')?.click()`);
    await sleep(350);
    await setInputValue('#order-search-dialog .order-search-input', 'شاورما');
    await sleep(250);
    await saveScreenshot('feature1-search-ar-dark.png');

    const darkSearchOverflow = await evalJs(`document.documentElement.scrollWidth <= 390`);
    await evalJs(`document.querySelector('#order-search-dialog .order-search-close-btn')?.click()`);
    await sleep(250);

    await evalJs(`document.getElementById('header-notifications-btn')?.click()`);
    await sleep(350);
    await saveScreenshot('feature1-notifications-ar-dark.png');
    const darkNotifOverflow = await evalJs(`document.documentElement.scrollWidth <= 390`);
    assert(
      darkSearchOverflow && darkNotifOverflow,
      'Arabic Dark: Both OrderSearchDialog and NotificationsCenterDialog render cleanly with zero overflow'
    );

    // -------------------------------------------------------------------------
    // 4. English LTR + Light Theme Screenshots & English Name Search
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        localStorage.setItem('app_language', 'en');
        localStorage.setItem('app_theme', 'light');
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1100);

    await evalJs(`document.getElementById('header-search-btn')?.click()`);
    await sleep(350);
    await setInputValue('#order-search-dialog .order-search-input', 'Youssef');
    await sleep(250);
    await saveScreenshot('feature1-search-en-light.png');

    const enSearchMatch = await evalJs(`
      (() => {
        const cards = Array.from(document.querySelectorAll('.order-search-result-card'));
        return {
          dir: document.documentElement.getAttribute('dir'),
          count: cards.length,
          text: cards[0] ? cards[0].textContent : '',
        };
      })()
    `);
    assert(
      enSearchMatch.dir === 'ltr' &&
        enSearchMatch.count === 1 &&
        enSearchMatch.text.includes('Youssef Ahmed'),
      'English Light (LTR): Order search matches localized student name "Youssef"',
      JSON.stringify(enSearchMatch)
    );

    await evalJs(`document.querySelector('#order-search-dialog .order-search-close-btn')?.click()`);
    await sleep(250);

    // -------------------------------------------------------------------------
    // 5. English LTR + Dark Theme: Muted Notifications Shortcut to Settings
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        localStorage.setItem('app_theme', 'dark');
        localStorage.setItem('notification_preferences', JSON.stringify({
          newOrdersEnabled: false,
          paymentConfirmationsEnabled: false
        }));
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1100);

    await evalJs(`document.getElementById('header-notifications-btn')?.click()`);
    await sleep(350);
    await saveScreenshot('feature1-notifications-muted-en-dark.png');

    const mutedCtaExists = await evalJs(`Boolean(document.getElementById('btn-open-notification-settings'))`);
    await evalJs(`document.getElementById('btn-open-notification-settings')?.click()`);
    await sleep(400);

    const jumpedToNotifSettings = await evalJs(`
      Boolean(document.getElementById('toggle-new-orders') || document.getElementById('toggle-payment-confirmations'))
    `);
    assert(
      mutedCtaExists && jumpedToNotifSettings,
      'English Dark: Muted Notifications Center shows shortcut CTA and jumps directly to EditNotifications settings'
    );

    // -------------------------------------------------------------------------
    // 6. Desktop Centered Viewport (1280 x 800): Dialog aligns to 390px phone column
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        localStorage.setItem('app_language', 'ar');
        localStorage.setItem('app_theme', 'light');
        localStorage.removeItem('notification_preferences');
      })()
    `);
    await setViewport(1280, 800, false);
    await pageClient.send('Page.reload');
    await sleep(1100);

    await evalJs(`document.getElementById('header-notifications-btn')?.click()`);
    await sleep(350);
    await saveScreenshot('feature1-desktop-1280x800.png');

    const desktopBounds = await evalJs(`
      (() => {
        const dlg = document.getElementById('notifications-center-dialog');
        const rect = dlg ? dlg.getBoundingClientRect() : null;
        const centerOffset = rect ? Math.abs((window.innerWidth - rect.width) / 2 - rect.left) : 999;
        return {
          width: rect ? Math.round(rect.width) : 0,
          left: rect ? Math.round(rect.left) : 0,
          centerOffset: Math.round(centerOffset),
        };
      })()
    `);
    assert(
      desktopBounds.width === 390 && desktopBounds.centerOffset <= 2,
      'Desktop 1280x800: Native <dialog> stays constrained to 390px width and centered over mobile canvas',
      JSON.stringify(desktopBounds)
    );
  } finally {
    pageClient.close();
    client.close();
    chromeProcess.kill('SIGTERM');
    previewProcess.kill('SIGTERM');
  }

  console.log(`\nBROWSER QA SUMMARY: ${passed} / ${passed + failed} PASSED`);
  process.exit(failed === 0 ? 0 : 1);
}

runBrowserQa().catch((err) => {
  console.error(err);
  process.exit(1);
});
