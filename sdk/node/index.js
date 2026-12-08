



 

class BoostPanelClient {
  


 
  constructor(apiKey, apiUrl = 'http://localhost:3001/api/v2') {
    if (!apiKey) throw new Error('BoostPanel API Key is required');
    this.apiKey = apiKey.trim();
    this.apiUrl = apiUrl.replace(/\/+$/, '');
  }

  

 
  async _request(action, params = {}) {
    const body = new URLSearchParams({
      key: this.apiKey,
      action,
      ...params
    });

    const res = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'BoostPanel-NodeSDK/1.0.0'
      },
      body: body.toString()
    });

    const text = await res.text();
    try {
      const data = JSON.parse(text);
      if (data && data.error) {
        throw new Error(`[BoostPanel API Error] ${data.error}`);
      }
      return data;
    } catch (err) {
      if (err.message.startsWith('[BoostPanel API Error]')) throw err;
      throw new Error(`Failed to parse response from ${this.apiUrl}: ${text.substring(0, 150)}`);
    }
  }

  


 
  async getBalance() {
    return this._request('balance');
  }

  


 
  async getServices() {
    return this._request('services');
  }

  








 
  async createOrder({ service, link, quantity, runs, interval }) {
    if (!service) throw new Error('service parameter is required');
    if (!link) throw new Error('link parameter is required');
    if (!quantity) throw new Error('quantity parameter is required');

    const params = {
      service: String(service),
      link: String(link).trim(),
      quantity: String(quantity)
    };

    if (runs) params.runs = String(runs);
    if (interval) params.interval = String(interval);

    return this._request('add', params);
  }

  



 
  async getStatus(orderId) {
    if (!orderId) throw new Error('orderId is required');
    return this._request('status', { order: String(orderId) });
  }

  



 
  async getMultipleStatuses(orderIds) {
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      throw new Error('orderIds must be a non-empty array');
    }
    return this._request('status', { orders: orderIds.join(',') });
  }

  



 
  async requestRefill(orderId) {
    if (!orderId) throw new Error('orderId is required');
    return this._request('refill', { order: String(orderId) });
  }

  



 
  async getRefillStatus(refillId) {
    if (!refillId) throw new Error('refillId is required');
    return this._request('refill_status', { refill: String(refillId) });
  }
}

module.exports = BoostPanelClient;
module.exports.BoostPanelClient = BoostPanelClient;
module.exports.default = BoostPanelClient;
