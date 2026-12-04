// src/config/const.js
// 배포: nginx가 /douzone-api/ 요청을 백엔드(8080)로 넘겨줌 (https에서도 동작)
// 로컬 개발: .env.development의 VITE_API_URL 사용
export const API_URL = import.meta.env.VITE_API_URL ?? "/douzone-api";
