// Adaptador de efectos del navegador. Se crea en main, no en el motor.
export function createBrowserPlatform(window) {
  const {document} = window;
  return Object.freeze({
    document,
    window,
    getStorage: () => window.localStorage,
    makeId: () => window.crypto.randomUUID(),
    confirm: message => window.confirm(message),
    alert: message => window.alert(message),
    schedule: (callback, delay) => window.setTimeout(callback, delay),
    cancelSchedule: id => window.clearTimeout(id),
    download(content, name) {
      const blob = new window.Blob([content], {type:'application/json'});
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      anchor.click();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  });
}
