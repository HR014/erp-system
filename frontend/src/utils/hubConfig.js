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
