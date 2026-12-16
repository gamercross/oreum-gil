// ?demo=1의 지어낸 강화 기록. 넥슨 응답과 같은 꼴로 답하고, 아무 데도 보내지 않는다.
import { 한국날 } from '/history-data.js';

const 줄 = (date) => `${date}T21:00:00.000+09:00`;
const 옵션 = (grade) => [{ value: '시험 옵션', grade }];

export function 시험기록(이름, 때 = Date.now()) {
  const 별 = (i, 날, item, before, after, 결과, 더 = {}) => ({ id: 's' + i, character_name: 이름, date_create: 줄(날), target_item: item, before_starforce_count: before, after_starforce_count: after, item_upgrade_result: 결과, destroy_defence: '파괴 방지 미적용', superior_item_flag: '슈페리얼 장비 미해당', upgrade_item: '', starforce_event_list: null, ...더 });
  const 잠 = (i, 날, type, 전, 뒤, 결과) => ({
    id: 'p' + i, character_name: 이름, date_create: 줄(날), potential_type: type, item_upgrade_result: 결과, item_level: 200, target_item: '아케인셰이드 시험 모자',
    ...(type === '잠재능력' ? { potential_option_grade: 뒤, before_potential_option: 옵션(전) } : { additional_potential_option_grade: 뒤, before_additional_potential_option: 옵션(전) }),
  });
  const 오늘 = 한국날(때), 어제 = 한국날(때, 1), 지난 = 한국날(때, 9);
  return {
    starforce: [
      별(1, 오늘, '아케인셰이드 시험 모자', 15, 16, '성공', { destroy_defence: '파괴 방지 적용' }),
      별(2, 오늘, '아케인셰이드 시험 모자', 16, 16, '실패(유지)'),
      별(3, 어제, '앱솔랩스 시험 신발', 12, 13, '성공', { starforce_event_list: [{ cost_discount_rate: '30', starforce_event_range: '' }] }),
      별(4, 지난, '앱솔랩스 시험 신발', 17, 0, '파괴'),
    ],
    potential: [잠(1, 오늘, '잠재능력', '유니크', '유니크', '실패'), 잠(2, 어제, '잠재능력', '유니크', '레전드리', '성공'), 잠(3, 지난, '에디셔널 잠재능력', '에픽', '에픽', '실패')],
    cube: [{ id: 'c1', character_name: 이름, date_create: 줄(어제), cube_type: '수상한 큐브', item_level: 160, target_item: '앱솔랩스 시험 신발' }],
  };
}

export function 시험부름(이름, 때 = Date.now()) {
  const 기록 = 시험기록(이름, 때);
  return async (주소) => {
    const u = new URL(주소), 길 = u.pathname.split('/').at(-1);
    const 몸 = 기록[길] ? { [길 + '_history']: 기록[길].filter((r) => r.date_create.startsWith(u.searchParams.get('date'))), next_cursor: null } : {};
    return { ok: true, json: async () => 몸 };
  };
}
