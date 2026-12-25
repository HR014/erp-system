export function isErpDemoMode() {
  return window.location.port === '4311' || new URLSearchParams(window.location.search).get('demo') === '1';
}

export function getHubPort() {
  return isErpDemoMode() ? '4310' : '3000';
}

export function getHubOrigin() {
  const url = new URL(window.location.origin);
  url.port = getHubPort();
  return url.origin;
}

export function getHubApiBase() {
  return `${getHubOrigin()}/api`;
}

/** fetch for BI Hub calls: sends the ERP login, which the Hub checks before sharing any data. */
export function hubFetch(url, options = {}) {
  let token = '';
  try {
    token = JSON.parse(sessionStorage.getItem('erp_session') || '{}').token || '';
  } catch {
    // Not signed in: the Hub will refuse the request.
  }
  return fetch(url, {
    ...options,
    headers: { ...options.headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  });
}

/** Opens a Hub file in a new tab (a plain link cannot carry the ERP login). */
export async function openHubFile(url) {
  const tab = window.open('', '_blank');
  try {
    const res = await hubFetch(url);
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'The file could not be opened.');
    const fileUrl = URL.createObjectURL(await res.blob());
    if (tab) tab.location.href = fileUrl;
    else window.location.href = fileUrl;
    setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
  } catch (err) {
    if (tab) tab.close();
    window.alert(err instanceof TypeError ? 'The BI Hub is not reachable.' : err.message);
  }
}
