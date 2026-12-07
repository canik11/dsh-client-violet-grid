// 只读自检：用假的 ctx 加载 index.js，检查（1）注册的两条路由路径、(2) GET 正常返回 200 且带图片、
// (3) 被 requestRejection 拒绝时返回同样的状态码且不读文件、(4) 非 GET/HEAD 为 405、(5) HEAD 无正文。
import { EventEmitter } from 'node:events';

const module_ = await import('file:///D:/dsh/WorkSpace/dsh-client-violet-grid/index.js');

function fakeResponse() {
  const res = new EventEmitter();
  res.headers = {};
  res.headersSent = false;
  res.writeHead = (status, headers = {}) => { res.headers = headers; res.status = status; res.headersSent = true; };
  res.end = (body) => { res.body = body; res.done = true; };
  return res;
}

async function run({ rejection, method }) {
  const routes = [];
  let rejectionAsked = 0;
  const ctx = {
    connection: {
      requestRejection: () => { rejectionAsked += 1; return rejection; },
    },
    webServer: { register: (route) => { routes.push(route); return () => {}; } },
    effect: (fn) => { fn(); return () => {}; },
  };
  module_.apply(ctx);
  const route = routes[0];
  const res = fakeResponse();
  route.handler({ method, headers: {} }, res);
  await new Promise((resolve) => setTimeout(resolve, 60));
  return {
    routes: routes.map((item) => item.path.split('/').pop()),
    status: res.status,
    bytes: res.body?.length ?? 0,
    rejectionAsked,
    contentType: res.headers['Content-Type'],
  };
}

const allowed = await run({ rejection: undefined, method: 'GET' });
const denied = await run({ rejection: 401, method: 'GET' });
const wrongMethod = await run({ rejection: undefined, method: 'POST' });
const head = await run({ rejection: undefined, method: 'HEAD' });
console.log(JSON.stringify({ allowed, denied, wrongMethod, head }, null, 1));
const ok = allowed.routes.join(',') === 'whale-work.png,whale-sleep.png'
  && allowed.status === 200 && allowed.bytes > 0 && allowed.contentType === 'image/png'
  && denied.status === 401 && denied.bytes === 0 && denied.rejectionAsked === 1
  && wrongMethod.status === 405
  && head.status === 200 && head.bytes === 0;
console.log(ok ? 'smoke: ok' : 'smoke: FAILED');
process.exit(ok ? 0 : 1);
