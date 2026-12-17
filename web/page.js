// 글만 있는 쪽: 머리말을 움직이고, 메일 주소가 설정돼 있으면 메일 줄을 보인다.
import '/nav.js';
import { CONTACT_EMAIL } from '/config.js';
import { 메일보이기 } from '/contact.js';

메일보이기(document, CONTACT_EMAIL);
