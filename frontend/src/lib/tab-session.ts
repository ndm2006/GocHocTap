const storageKey = 'gochoctap-tab';
export const tabHeader = 'X-GHT-Tab';

let tabId = '';

export function currentTabId() {
  return tabId;
}

export async function initializeTabSession() {
  try {
    tabId = sessionStorage.getItem(storageKey) ?? crypto.randomUUID();
    if (navigator.locks && !(await holdTabLock(tabId))) {
      // A duplicated tab can start with a copy of the opener's sessionStorage.
      tabId = crypto.randomUUID();
      await holdTabLock(tabId);
    }
    sessionStorage.setItem(storageKey, tabId);
  } catch {
    // Without tab storage the browser keeps using its shared session.
    tabId = '';
  }
}

function holdTabLock(id: string) {
  return new Promise<boolean>((resolve) => {
    void navigator.locks
      .request(storageKey + ':' + id, { ifAvailable: true }, (lock) => {
        resolve(Boolean(lock));
        if (lock) {
          return new Promise<void>((release) => {
            window.addEventListener('pagehide', () => release(), { once: true });
          });
        }
      })
      .catch(() => resolve(true));
  });
}

// Browser navigations, images and EventSource cannot send a custom header.
export function tabSessionUrl(path: string) {
  if (!tabId || !/^\/(?:api\/|oauth2\/authorization\/)/.test(path)) return path;
  const url = new URL(path, window.location.origin);
  url.searchParams.set('ght_tab', tabId);
  return url.pathname + url.search + url.hash;
}
