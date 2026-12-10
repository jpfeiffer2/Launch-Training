/* Apps Script POSTs are opaque cross-origin. Confirm using the status route with
   an unguessable request ID, so the UI never reports success before the server. */
window.LaunchQ1Api = (() => {
  'use strict';
  function newRequestId() {
    return crypto.randomUUID();
  }
  function readStatus(endpoint, requestId) {
    return new Promise((resolve, reject) => {
      const callback = 'launchQ1Status_' + newRequestId().replace(/-/g, '');
      const script = document.createElement('script');
      let timer;
      const clean = () => {
        clearTimeout(timer);
        script.remove();
        delete window[callback];
      };
      window[callback] = response => { clean(); resolve(response); };
      script.onerror = () => { clean(); reject(new Error('Status unavailable')); };
      timer = setTimeout(() => { clean(); reject(new Error('Status timed out')); }, 5000);
      const url = new URL(endpoint);
      url.searchParams.set('action', 'q1Status');
      url.searchParams.set('requestId', requestId);
      url.searchParams.set('callback', callback);
      url.searchParams.set('_', String(Date.now()));
      script.src = url.href;
      document.head.appendChild(script);
    });
  }
  async function request(action, data) {
    const config = window.LAUNCH_CERTIFICATE_CONFIG;
    if (!config?.endpoint || !config.secret) throw new Error('Training service is not configured. Please contact Launch Support.');
    let networkError = false;
    try {
      await fetch(config.endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({...data, action, secret: config.secret})
      });
    } catch (_) { networkError = true; }
    // A failed fetch may still have reached Apps Script. Check the same ID.
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        const result = await readStatus(config.endpoint, data.requestId);
        if (result?.q1 === true && result.status === 'success') return result;
        if (result?.q1 === true && result.status === 'error') {
          const error = new Error(result.message || 'The training service could not complete your request.');
          error.confirmed = true;
          throw error;
        }
      } catch (error) {
        if (error.confirmed) throw error;
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    throw new Error(networkError ? 'Unable to confirm the request. Check your connection and try again.' : 'Training service has not confirmed the request. Please try again or contact Launch Support.');
  }
  return {newRequestId, request};
})();
