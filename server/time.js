// 한국 시간. 넥슨의 날짜(date)는 모두 한국 날짜라서, 서버가 어느 나라에서 돌든 이것으로 「오늘」을 센다.
const KST = 9 * 3600000;
export const kstDate = (ms) => new Date(ms + KST).toISOString().slice(0, 10); // YYYY-MM-DD
export const kstHour = (ms) => new Date(ms + KST).getUTCHours();
