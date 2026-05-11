// DE-05: Offline mode queue management
const localforage = require('localforage');

const queueDB = localforage.createInstance({
  name: 'RentalPlatform',
  storeName: 'offlineQueue'
});

class OfflineQueue {
  constructor() {
    this.queueKey = 'pending_requests';
    this.isProcessing = false;
  }

  async queueRequest(config) {
    const queue = await this.getQueue();
    queue.push({
      id: Date.now(),
      config,
      timestamp: new Date().toISOString(),
      retries: 0
    });
    await this.saveQueue(queue);
    
    // Show offline notification
    this.showNotification();
    
    return Promise.reject({ offline: true, message: 'You are offline. Request queued.' });
  }

  async processQueue() {
    if (!navigator.onLine || this.isProcessing) return;
    
    this.isProcessing = true;
    const queue = await this.getQueue();
    
    for (const item of queue) {
      try {
        await fetch(item.config.url, {
          method: item.config.method,
          headers: item.config.headers,
          body: item.config.data
        });
        await this.removeFromQueue(item.id);
      } catch (error) {
        console.error('Failed to process queued request:', error);
      }
    }
    
    this.isProcessing = false;
  }

  async getQueue() {
    return (await queueDB.getItem(this.queueKey)) || [];
  }

  async saveQueue(queue) {
    await queueDB.setItem(this.queueKey, queue);
  }

  async removeFromQueue(id) {
    const queue = await this.getQueue();
    const filtered = queue.filter(item => item.id !== id);
    await this.saveQueue(filtered);
  }

  showNotification() {
    const toast = document.createElement('div');
    toast.className = 'offline-toast';
    toast.innerHTML = '📡 You are offline. Your request will be sent when connection returns.';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}

export const offlineQueue = new OfflineQueue();

window.addEventListener('online', () => offlineQueue.processQueue());