import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DEBUG_PORT = 9225;
const PREVIEW_PORT = 4176;
const TARGET_URL = `http://localhost:${PREVIEW_PORT}/restaurant-web-demo/`;
const SCREENSHOT_DIR =
  process.env.QA_SCREENSHOT_DIR ||
  'C:\\Users\\Star\\.gemini\\antigravity\\brain\\fb8a9a46-84ca-4bf1-b997-c85f8d94620e\\scratch\\qa-screenshots';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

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
    this.eventHandlers = new Map();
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
      } else if (msg.method && this.eventHandlers.has(msg.method)) {
        this.eventHandlers.get(msg.method)(msg.params);
      }
    };
  }

  on(method, handler) {
    this.eventHandlers.set(method, handler);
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
      } catch {}
    }
  }
}

async function runBrowserQa() {
  let passed = 0;
  let failed = 0;
  const consoleErrors = [];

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

  pageClient.on('Runtime.exceptionThrown', (params) => {
    consoleErrors.push(params.exceptionDetails?.text || 'Uncaught exception');
  });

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
    const fullPath = path.join(SCREENSHOT_DIR, filename);
    fs.writeFileSync(fullPath, Buffer.from(shot.data, 'base64'));
    console.log(`[SAVED SCREENSHOT] ${fullPath}`);
  };

  const setInputValue = async (selector, value) => {
    await evalJs(`
      (() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        if (!input) return false;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, ${JSON.stringify(value)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()
    `);
  };

  try {
    await setViewport(390, 844, true);
    await pageClient.send('Page.navigate', { url: TARGET_URL });
    await sleep(1400);

    // Clear storage & start in Arabic RTL + Light Mode
    await evalJs(`
      (() => {
        localStorage.clear();
        localStorage.setItem('app_language', 'ar');
        localStorage.setItem('app_theme', 'light');
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1200);

    // -------------------------------------------------------------------------
    // 1. Bottom Navigation: 5 Tabs layout & zero overflow at 390px
    // -------------------------------------------------------------------------
    const navCheck390 = await evalJs(`
      (() => {
        const items = Array.from(document.querySelectorAll('.bottom-nav-footer .nav-item'));
        const labels = items.map((el) => el.querySelector('.nav-label')?.textContent?.trim());
        const anyClipped = items.some((el) => {
          const r = el.getBoundingClientRect();
          return r.width < 44 || r.height < 44 || r.right > 391 || r.left < -1;
        });
        return {
          count: items.length,
          labels,
          anyClipped,
          scrollW: document.documentElement.scrollWidth,
        };
      })()
    `);
    assert(
      navCheck390.count === 5 &&
        !navCheck390.anyClipped &&
        navCheck390.scrollW <= 390 &&
        navCheck390.labels.includes('العرض'),
      'Arabic Light 390px: BottomNavigation renders all 5 touch-friendly tabs with zero clipping/overflow',
      JSON.stringify(navCheck390)
    );

    // -------------------------------------------------------------------------
    // 2. EditRestaurantInfo Persistence & Accessible Validation
    // -------------------------------------------------------------------------
    await evalJs(`document.getElementById('nav-tab-settings')?.click()`);
    await sleep(300);
    await evalJs(`
      (() => {
        const rows = Array.from(document.querySelectorAll('.settings-row-btn'));
        const infoRow = rows.find((r) => r.textContent.includes('بيانات المطعم'));
        if (infoRow) infoRow.click();
      })()
    `);
    await sleep(350);

    // Test invalid email validation focuses input & shows inline error
    await setInputValue('#restaurant-email-field', 'bad-email-format');
    await evalJs(`document.getElementById('btn-save-restaurant-info')?.click()`);
    await sleep(250);

    const invalidState = await evalJs(`
      (() => {
        const input = document.getElementById('restaurant-email-field');
        const err = document.getElementById('restaurant-email-error');
        return {
          ariaInvalid: input?.getAttribute('aria-invalid'),
          describedBy: input?.getAttribute('aria-describedby'),
          focusedId: document.activeElement?.id,
          hasErrorText: Boolean(err && err.textContent.trim().length > 0),
        };
      })()
    `);
    assert(
      invalidState.ariaInvalid === 'true' &&
        invalidState.describedBy === 'restaurant-email-error' &&
        invalidState.focusedId === 'restaurant-email-field' &&
        invalidState.hasErrorText,
      'EditRestaurantInfo: Invalid email blocks save, displays inline error, sets ARIA attributes, and focuses field',
      JSON.stringify(invalidState)
    );

    // Enter valid data and save
    await setInputValue('#restaurant-phone-field', '0109 555 4433');
    await setInputValue('#restaurant-address-field', 'مبنى الهندسة - كشك رقم 9');
    await setInputValue('#restaurant-whatsapp-field', '0109 555 4433');
    await setInputValue('#restaurant-email-field', 'campus9@goodfood.eg');
    await sleep(150);
    await saveScreenshot('edit-restaurant-info-ar-light.png');

    await evalJs(`document.getElementById('btn-save-restaurant-info')?.click()`);
    await sleep(350);

    // Reload page and verify persisted values in Settings row & reopened form
    await pageClient.send('Page.reload');
    await sleep(1100);
    await evalJs(`document.getElementById('nav-tab-settings')?.click()`);
    await sleep(300);

    const subtitleReflected = await evalJs(`
      (() => {
        const rows = Array.from(document.querySelectorAll('.settings-row-btn'));
        const infoRow = rows.find((r) => r.textContent.includes('بيانات المطعم'));
        return infoRow ? infoRow.textContent : '';
      })()
    `);

    await evalJs(`
      (() => {
        const rows = Array.from(document.querySelectorAll('.settings-row-btn'));
        const infoRow = rows.find((r) => r.textContent.includes('بيانات المطعم'));
        if (infoRow) infoRow.click();
      })()
    `);
    await sleep(300);

    const persistedForm = await evalJs(`
      ({
        phone: document.getElementById('restaurant-phone-field')?.value,
        address: document.getElementById('restaurant-address-field')?.value,
        whatsapp: document.getElementById('restaurant-whatsapp-field')?.value,
        email: document.getElementById('restaurant-email-field')?.value,
      })
    `);
    assert(
      subtitleReflected.includes('مبنى الهندسة - كشك رقم 9') &&
        persistedForm.phone === '0109 555 4433' &&
        persistedForm.address === 'مبنى الهندسة - كشك رقم 9' &&
        persistedForm.email === 'campus9@goodfood.eg',
      'EditRestaurantInfo: Saved restaurant info persists across full page reload and updates Settings row',
      JSON.stringify({ subtitleReflected, persistedForm })
    );

    // -------------------------------------------------------------------------
    // 3. Demo Tools Page: Live Stats, Simulate Order, NewOrderBanner, Inspect
    // -------------------------------------------------------------------------
    await evalJs(`document.getElementById('nav-tab-demo')?.click()`);
    await sleep(350);
    await saveScreenshot('demo-tools-ar-light.png');

    const initialStats = await evalJs(`
      ({
        total: document.getElementById('demo-stat-total-orders')?.textContent?.trim(),
        pending: document.getElementById('demo-stat-pending-orders')?.textContent?.trim(),
        avail: document.getElementById('demo-stat-available-items')?.textContent?.trim(),
        scrollW: document.documentElement.scrollWidth,
      })
    `);
    assert(
      initialStats.total === '10' &&
        initialStats.pending === '2' &&
        initialStats.avail === '6/7' &&
        initialStats.scrollW <= 390,
      'DemoToolsPage: Displays accurate live counts (10 orders, 2 pending, 6/7 available) with zero overflow',
      JSON.stringify(initialStats)
    );

    // Simulate a new order
    await evalJs(`document.getElementById('btn-simulate-order')?.click()`);
    await sleep(350);
    await saveScreenshot('demo-tools-simulated-banner-ar-light.png');

    const afterSimulate = await evalJs(`
      ({
        total: document.getElementById('demo-stat-total-orders')?.textContent?.trim(),
        pending: document.getElementById('demo-stat-pending-orders')?.textContent?.trim(),
        bannerVisible: Boolean(document.getElementById('new-order-alert-banner')),
        bannerText: document.getElementById('new-order-alert-banner')?.textContent || '',
        lastCardVisible: Boolean(document.getElementById('demo-last-simulated-card')),
        bellBadge: document.querySelector('#header-notifications-btn .notification-count-badge')?.textContent?.trim(),
      })
    `);
    assert(
      afterSimulate.total === '11' &&
        afterSimulate.pending === '3' &&
        afterSimulate.bannerVisible &&
        afterSimulate.bannerText.includes('#1051') &&
        afterSimulate.lastCardVisible &&
        afterSimulate.bellBadge === '6',
      'Simulate Order: Creates #1051, increments pending (2->3) & bell badge (5->6), shows visual NewOrderBanner & preview card',
      JSON.stringify(afterSimulate)
    );

    // Click View Order in banner -> navigates to Orders pending tab & opens SummaryModal for #1051
    await evalJs(`document.getElementById('btn-banner-view-order')?.click()`);
    await sleep(400);
    const inspectedOrder = await evalJs(`
      ({
        modalOrderNum: document.querySelector('.summary-modal .modal-order-number')?.textContent?.trim(),
        bannerDismissed: !document.getElementById('new-order-alert-banner'),
      })
    `);
    assert(
      inspectedOrder.modalOrderNum === '#1051' && inspectedOrder.bannerDismissed,
      'NewOrderBanner: Clicking View Order dismisses banner, switches to Orders, and opens #1051 SummaryModal',
      JSON.stringify(inspectedOrder)
    );

    await evalJs(`document.querySelector('.summary-modal .modal-close-btn')?.click()`);
    await sleep(250);

    // -------------------------------------------------------------------------
    // 4. Sound Alert Toggle Containment (D-045) & Persistence
    // -------------------------------------------------------------------------
    await evalJs(`document.getElementById('nav-tab-demo')?.click()`);
    await sleep(300);

    const measureToggle = async () =>
      evalJs(`
        (() => {
          const track = document.getElementById('toggle-demo-sound');
          const knob = track?.querySelector('.demo-toggle-knob');
          const tr = track.getBoundingClientRect();
          const kr = knob.getBoundingClientRect();
          return {
            checked: track.getAttribute('aria-checked'),
            offsetLeft: Math.round(kr.left - tr.left),
            offsetRight: Math.round(tr.right - kr.right),
            isInside: kr.left >= tr.left && kr.right <= tr.right,
            testBtnDisabled: document.getElementById('btn-test-demo-sound')?.disabled,
          };
        })()
      `);

    const toggleOn = await measureToggle();
    await evalJs(`document.getElementById('toggle-demo-sound')?.click()`);
    await sleep(250);
    const toggleOff = await measureToggle();

    assert(
      toggleOn.checked === 'true' &&
        toggleOn.isInside &&
        !toggleOn.testBtnDisabled &&
        toggleOff.checked === 'false' &&
        toggleOff.isInside &&
        toggleOff.testBtnDisabled,
      'Sound Toggle: Knob stays 100% inside track in both ON and OFF states in RTL and disables Test Sound when muted',
      JSON.stringify({ toggleOn, toggleOff })
    );

    // -------------------------------------------------------------------------
    // 5. Working-Hours Sync Closed State Blocks Simulation
    // -------------------------------------------------------------------------
    await evalJs(`
      (() => {
        localStorage.setItem('restaurant_profile', JSON.stringify({
          name: 'مطعم الأطايب',
          branch: 'فرع الحرم الجامعي',
          isOpen: false
        }));
        const rawSettings = localStorage.getItem('restaurant_menu_settings_v1');
        const settings = rawSettings ? JSON.parse(rawSettings) : {};
        settings.autoAvailability = { syncWithWorkingHours: true, dailyAutoReset: false };
        localStorage.setItem('restaurant_menu_settings_v1', JSON.stringify(settings));
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1100);
    await evalJs(`document.getElementById('nav-tab-demo')?.click()`);
    await sleep(300);

    const closedBlockCheck = await evalJs(`
      ({
        disabled: document.getElementById('btn-simulate-order')?.disabled,
        hasWarning: Boolean(document.getElementById('demo-closed-warning')),
      })
    `);
    assert(
      closedBlockCheck.disabled === true && closedBlockCheck.hasWarning,
      'Working-Hours Sync: Closed restaurant cleanly disables order simulation and shows inline warning',
      JSON.stringify(closedBlockCheck)
    );

    // -------------------------------------------------------------------------
    // 6. Native <dialog> Reset Demo Data Confirmation & Full State Restore
    // -------------------------------------------------------------------------
    await evalJs(`document.getElementById('btn-reset-demo-data')?.click()`);
    await sleep(300);
    await saveScreenshot('reset-demo-dialog-ar-light.png');

    const dialogCheck = await evalJs(`
      (() => {
        const dlg = document.getElementById('reset-demo-dialog');
        const rect = dlg?.getBoundingClientRect();
        return {
          open: Boolean(dlg && dlg.open),
          focusedId: document.activeElement?.id,
          width: rect ? Math.round(rect.width) : 0,
        };
      })()
    `);
    assert(
      dialogCheck.open &&
        dialogCheck.focusedId === 'btn-cancel-reset-demo' &&
        dialogCheck.width <= 360,
      'ResetDemoDialog: Opens as native modal <dialog> with safe Cancel button focused initially',
      JSON.stringify(dialogCheck)
    );

    // Confirm reset -> restores 10 seed orders, default restaurant info, sound enabled, open profile
    await evalJs(`document.getElementById('btn-confirm-reset-demo')?.click()`);
    await sleep(350);

    const afterReset = await evalJs(`
      ({
        dialogClosed: !document.getElementById('reset-demo-dialog')?.open,
        total: document.getElementById('demo-stat-total-orders')?.textContent?.trim(),
        pending: document.getElementById('demo-stat-pending-orders')?.textContent?.trim(),
        avail: document.getElementById('demo-stat-available-items')?.textContent?.trim(),
        soundChecked: document.getElementById('toggle-demo-sound')?.getAttribute('aria-checked'),
        simulateEnabled: !document.getElementById('btn-simulate-order')?.disabled,
        infoCleared: localStorage.getItem('restaurant_info') === null,
      })
    `);
    assert(
      afterReset.dialogClosed &&
        afterReset.total === '10' &&
        afterReset.pending === '2' &&
        afterReset.avail === '6/7' &&
        afterReset.soundChecked === 'true' &&
        afterReset.simulateEnabled &&
        afterReset.infoCleared,
      'Reset Demo Data: Restores exact 10 seed orders, 6/7 menu items, default sound=ON, open status, and clears custom restaurant info',
      JSON.stringify(afterReset)
    );

    // -------------------------------------------------------------------------
    // 7. Narrower Phone Width (360 x 780 CSS px) Overflow Check
    // -------------------------------------------------------------------------
    await setViewport(360, 780, true);
    await sleep(250);
    await saveScreenshot('demo-tools-ar-light-360px.png');

    const narrowCheck = await evalJs(`
      (() => {
        const navItems = Array.from(document.querySelectorAll('.bottom-nav-footer .nav-item'));
        const minNavWidth = Math.min(...navItems.map((el) => el.getBoundingClientRect().width));
        return {
          scrollW: document.documentElement.scrollWidth,
          minNavWidth: Math.round(minNavWidth),
        };
      })()
    `);
    assert(
      narrowCheck.scrollW <= 360 && narrowCheck.minNavWidth >= 44,
      'Narrow Phone 360px: Zero horizontal overflow and all 5 BottomNavigation targets remain >= 44px wide',
      JSON.stringify(narrowCheck)
    );

    // -------------------------------------------------------------------------
    // 8. Arabic Dark Theme & English Light Theme Screenshots at 390 x 844
    // -------------------------------------------------------------------------
    await setViewport(390, 844, true);
    await evalJs(`localStorage.setItem('app_theme', 'dark')`);
    await pageClient.send('Page.reload');
    await sleep(1100);
    await evalJs(`document.getElementById('nav-tab-demo')?.click()`);
    await sleep(300);
    await evalJs(`document.getElementById('btn-simulate-order')?.click()`);
    await sleep(300);
    await saveScreenshot('demo-tools-ar-dark.png');

    const darkScroll = await evalJs(`document.documentElement.scrollWidth <= 390`);
    await evalJs(`document.getElementById('btn-reset-demo-data')?.click()`);
    await sleep(250);
    await saveScreenshot('reset-demo-dialog-ar-dark.png');
    await evalJs(`document.getElementById('btn-cancel-reset-demo')?.click()`);
    await sleep(200);

    await evalJs(`
      (() => {
        localStorage.setItem('app_language', 'en');
        localStorage.setItem('app_theme', 'light');
      })()
    `);
    await pageClient.send('Page.reload');
    await sleep(1100);
    await evalJs(`document.getElementById('nav-tab-demo')?.click()`);
    await sleep(300);
    await saveScreenshot('demo-tools-en-light.png');

    const enCheck = await evalJs(`
      ({
        dir: document.documentElement.getAttribute('dir'),
        title: document.querySelector('.demo-page-title')?.textContent?.trim(),
        scrollW: document.documentElement.scrollWidth,
      })
    `);
    assert(
      darkScroll && enCheck.dir === 'ltr' && enCheck.title === 'Demo Tools' && enCheck.scrollW <= 390,
      'Arabic Dark & English Light: Render cleanly at 390x844 with zero horizontal overflow',
      JSON.stringify({ darkScroll, enCheck })
    );

    // -------------------------------------------------------------------------
    // 9. Desktop Centered Viewport (1280 x 800): ResetDialog centered over 390px canvas
    // -------------------------------------------------------------------------
    await setViewport(1280, 800, false);
    await evalJs(`localStorage.setItem('app_language', 'ar')`);
    await pageClient.send('Page.reload');
    await sleep(1100);
    await evalJs(`document.getElementById('nav-tab-demo')?.click()`);
    await sleep(250);
    await evalJs(`document.getElementById('btn-reset-demo-data')?.click()`);
    await sleep(300);
    await saveScreenshot('demo-tools-desktop-1280x800.png');

    const desktopBounds = await evalJs(`
      (() => {
        const dlg = document.getElementById('reset-demo-dialog');
        const rect = dlg?.getBoundingClientRect();
        const centerOffset = rect ? Math.abs((window.innerWidth - rect.width) / 2 - rect.left) : 999;
        return {
          width: rect ? Math.round(rect.width) : 0,
          centerOffset: Math.round(centerOffset),
        };
      })()
    `);
    assert(
      desktopBounds.width <= 360 && desktopBounds.centerOffset <= 2,
      'Desktop 1280x800: Native ResetDemoDialog stays constrained and centered over 390px canvas',
      JSON.stringify(desktopBounds)
    );

    // -------------------------------------------------------------------------
    // 10. Console Errors Check
    // -------------------------------------------------------------------------
    assert(
      consoleErrors.length === 0,
      'Browser console logged zero uncaught runtime errors',
      JSON.stringify(consoleErrors)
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
