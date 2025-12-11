(function () {
  const apiBase = "/api/push";

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async function getConfig() {
    const res = await fetch(`${apiBase}/config`, { credentials: "include" });
    return res.json();
  }

  async function getPreferences() {
    const res = await fetch(`${apiBase}/preferences`, { credentials: "include" });
    return res.json();
  }

  async function updatePreferences(prefs) {
    const res = await fetch(`${apiBase}/preferences`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(prefs),
    });
    return res.json();
  }

  async function saveSubscription(subscription) {
    return fetch(`${apiBase}/subscriptions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(subscription),
    }).then((res) => res.json());
  }

  async function registerPush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      throw new Error("Push notification tidak didukung di browser ini");
    }

    const config = await getConfig();
    const publicKey = config?.data?.publicKey;
    if (!publicKey) {
      throw new Error("VAPID public key belum dikonfigurasi di server");
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Izin notifikasi ditolak");
    }

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });

    const payload = subscription.toJSON();
    await saveSubscription(payload);
    return payload;
  }

  window.pushSettings = {
    isSupported: () => "serviceWorker" in navigator && "PushManager" in window,
    registerPush,
    getPreferences,
    updatePreferences,
    getConfig,
  };
})();


