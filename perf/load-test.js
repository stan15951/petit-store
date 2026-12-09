import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 10 },
    { duration: '30s', target: 25 },
    { duration: '15s', target: 0 }
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01']
  }
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const resHealth = http.get(`${BASE_URL}/health`);
  check(resHealth, { 'health status 200': (r) => r.status === 200 });

  const resCatalogo = http.get(`${BASE_URL}/api/peluches`);
  check(resCatalogo, {
    'peluches status 200': (r) => r.status === 200,
    'peluches tiene datos': (r) => JSON.parse(r.body).total > 0
  });

  const resCat = http.get(`${BASE_URL}/api/categorias`);
  check(resCat, { 'categorias status 200': (r) => r.status === 200 });

  sleep(1);
}
