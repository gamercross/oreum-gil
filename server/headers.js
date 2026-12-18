// 화면 파일에 붙이는 머리글. 이 컴퓨터(local.mjs)와 올린 곳(dist/_headers)이 같은 것을 쓴다.
export const 화면머리 = {
  'content-security-policy': "default-src 'none'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; img-src 'self' data:; connect-src 'self' https://open.api.nexon.com https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'cache-control': 'no-cache',
};
