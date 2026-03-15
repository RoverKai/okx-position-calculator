import hmacSHA256 from 'crypto-js/hmac-sha256';
import Base64 from 'crypto-js/enc-base64';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: any, sender, sendResponse: (response?: any) => void) => {
    // We handle responses asynchronously. Call the async helper and then send the resolved
    // result via sendResponse. Returning true keeps the message channel open.
    if (message.type === 'VALIDATE_API_KEY') {
      validateApiKey(message)
        .then(result => sendResponse(result))
        .catch(err => sendResponse({ success: false, msg: String(err) }));
      return true;
    }

    if (message.type === 'PLACE_ORDER') {
      placeOrder(message)
        .then(result => sendResponse(result))
        .catch(err => sendResponse({ success: false, msg: String(err) }));
      return true;
    }

    if (message.type === 'GET_BALANCE') {
      getBalance(message)
        .then(result => sendResponse(result))
        .catch(err => sendResponse({ success: false, msg: String(err) }));
      return true;
    }

    return false;
  });
});

const validateApiKey = async (message: any) => {
  const { apiKey, apiSecret, passphrase } = message.data;
  try {
    // 1. 准备请求参数
    const timestamp = new Date().toISOString(); // OKX 要求 ISO 格式：2023-05-26T08:23:45.678Z
    const method = 'GET';
    const requestPath = '/api/v5/account/config';

    // 2. 计算签名 (OKX 签名公式: timestamp + method + requestPath + body)
    // GET 请求 body 为空字符串
    const signMessage = timestamp + method + requestPath;
    const hash = hmacSHA256(signMessage, apiSecret);
    const sign = Base64.stringify(hash);

    // 3. 发送请求并返回可序列化的结果
    const res = await fetch(`https://www.okx.com${requestPath}`, {
      method: method,
      headers: {
        'OK-ACCESS-KEY': apiKey,
        'OK-ACCESS-SIGN': sign,
        'OK-ACCESS-TIMESTAMP': timestamp,
        'OK-ACCESS-PASSPHRASE': passphrase,
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json().catch(() => null);
    return { success: res.ok, status: res.status, data };
  } catch (error) {
    console.error('Fetch Error:', error);
    return { success: false, msg: '网络连接失败，请检查网络或代理', error: String(error) };
  }
}

const placeOrder = async (message: any) => {
  console.log('handle place order');
  const { apiKey, apiSecret, passphrase } = message.data;
  const { symbol, side, sz, px } = message.data; // 交易对、方向、数量、价格

  // 1. 组装 Body
  const body = {
    instId: symbol,
    tdMode: 'isolated', // 逐仓 isolated, 全仓 cross
    side: side,      // buy 或 sell
    ordType: 'limit', // 限价单 limit
    sz: sz,          // 数量
    px: px,          // 价格
    ccy: 'USDT'
  };
  console.log('requestbody', body);
  const bodyString = JSON.stringify(body);

  const timestamp = new Date().toISOString();
  const method = 'POST';
  const requestPath = '/api/v5/trade/order';

  // 2. 签名：注意最后必须加上 bodyString
  const signMessage = timestamp + method + requestPath + bodyString;
  const sign = Base64.stringify(hmacSHA256(signMessage, apiSecret));

  // 3. 发起 POST 请求 并返回可序列化的结果
  try {
    const res = await fetch(`https://www.okx.com${requestPath}`, {
      method: method,
      headers: {
        'OK-ACCESS-KEY': apiKey,
        'OK-ACCESS-SIGN': sign,
        'OK-ACCESS-TIMESTAMP': timestamp,
        'OK-ACCESS-PASSPHRASE': passphrase,
        'Content-Type': 'application/json',
      },
      body: bodyString // 别忘了传 body
    });

    const data = await res.json().catch(() => null);
    return data;
  } catch (err) {
    console.error('fetch 失败', err);
    return { success: false, msg: String(err) };
  }
}

const getBalance = async (message: any) => {
  const { apiKey, apiSecret, passphrase, ccy } = message.data;
  try {
    // 1. 准备请求参数
    const timestamp = new Date().toISOString();
    const method = 'GET';
    const requestPath = `/api/v5/account/balance?ccy=${ccy}`;

    // 2. 计算签名 (OKX 签名公式: timestamp + method + requestPath + body)
    // GET 请求 body 为空字符串
    const signMessage = timestamp + method + requestPath;
    const hash = hmacSHA256(signMessage, apiSecret);
    const sign = Base64.stringify(hash);

    // 3. 发送请求并返回可序列化的结果
    const res = await fetch(`https://www.okx.com${requestPath}`, {
      method: method,
      headers: {
        'OK-ACCESS-KEY': apiKey,
        'OK-ACCESS-SIGN': sign,
        'OK-ACCESS-TIMESTAMP': timestamp,
        'OK-ACCESS-PASSPHRASE': passphrase,
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json().catch(() => null);
    return { success: res.ok, data: data.data };
  } catch (error) {
    console.error('Fetch Error in getBalance:', error);
    return { success: false, msg: '网络连接失败，请检查网络或代理', error: String(error) };
  }
}
