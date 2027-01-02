// Only a same-origin window that opened this callback may receive the result.
const payload = document.currentScript.dataset.result;
document.currentScript.remove();
history.replaceState(null, "", location.pathname);
if (window.opener && payload) {
  window.opener.postMessage({ type: "ud.oauth", result: JSON.parse(atob(payload)) }, location.origin);
  window.close();
}
