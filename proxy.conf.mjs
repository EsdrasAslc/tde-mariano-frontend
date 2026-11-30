import { existsSync } from 'node:fs';

const target =
  process.env['API_PROXY_TARGET'] ??
  (existsSync('/.dockerenv') ? 'http://backend:8080' : 'http://localhost:8080');

export default {
  '/api': {
    target,
    secure: false,
    changeOrigin: true,
    pathRewrite: {
      '^/api': '',
    },
  },
};
