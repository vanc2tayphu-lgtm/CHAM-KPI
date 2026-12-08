export type KpiGroup = 'A' | 'B' | 'C';

export type UserRole =
  | 'principal'
  | 'vice_principal'
  | 'head_cm'
  | 'deputy_cm'
  | 'teacher'
  | 'head_vp'
  | 'deputy_vp'
  | 'staff'
  | 'party_cell';

export type RatingLevel = 'HTXS' | 'HTT' | 'HT' | 'KHT';

export interface CriterionDef {
  id: string;
  code: string;
  title: string;
  maxScore: number;
  description: string;
  evidenceExamples?: string;
}

export interface ScoreEntry {
  self: number;
  team: number;
  principal: number;
  final: number;
  notApplicable?: boolean;
  note?: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  principal: 'Hiệu trưởng',
  vice_principal: 'Phó Hiệu trưởng',
  head_cm: 'Tổ trưởng chuyên môn',
  deputy_cm: 'Tổ phó chuyên môn',
  teacher: 'Giáo viên',
  head_vp: 'Tổ trưởng Văn phòng',
  deputy_vp: 'Tổ phó Văn phòng',
  staff: 'Nhân viên',
  party_cell: 'Chi bộ Đảng',
};

export const GROUP_LABELS: Record<KpiGroup, string> = {
  A: 'Nhóm A – Viên chức quản lý',
  B: 'Nhóm B – Tổ CM & Giáo viên',
  C: 'Nhóm C – Tổ VP & Nhân viên',
};

export const RATING_LABELS: Record<RatingLevel, string> = {
  HTXS: 'Hoàn thành xuất sắc nhiệm vụ',
  HTT: 'Hoàn thành tốt nhiệm vụ',
  HT: 'Hoàn thành nhiệm vụ',
  KHT: 'Không hoàn thành nhiệm vụ',
};

export const RATING_COLORS: Record<RatingLevel, string> = {
  HTXS: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  HTT: 'bg-blue-100 text-blue-800 border-blue-300',
  HT: 'bg-amber-100 text-amber-800 border-amber-300',
  KHT: 'bg-rose-100 text-rose-800 border-rose-300',
};

export const WORKFLOW_STEPS = [
  { step: 1, title: 'Cá nhân kê khai & tự chấm', form: 'Mẫu 01 & 02' },
  { step: 2, title: 'Tổ họp góp ý & biểu quyết', form: 'Mẫu 03 & 04' },
  { step: 3, title: 'Hiệu trưởng nhận xét & duyệt', form: 'Mẫu 04 & 05' },
  { step: 4, title: 'Chi bộ xem xét, kết luận', form: 'Bước 4' },
  { step: 5, title: 'Công khai & lưu hồ sơ', form: 'Hoàn tất' },
] as const;

// Điều 7: Tiêu chí chung - 30 điểm
export const COMMON_CRITERIA: CriterionDef[] = [
  {
    id: 'c1',
    code: 'I.1',
    title: 'Phẩm chất chính trị, đạo đức; kỷ luật, kỷ cương',
    maxScore: 10,
    description:
      'Chấp hành chủ trương, pháp luật, quy định; đạo đức nghề nghiệp; trung thực, công bằng; đoàn kết; tự phê bình; chấp hành phân công; báo cáo trung thực.',
  },
  {
    id: 'c2',
    code: 'I.2',
    title: 'Năng lực chuyên môn, trách nhiệm, thái độ và phối hợp',
    maxScore: 10,
    description:
      'Năng lực theo vị trí việc làm; xử lý nhiệm vụ thường xuyên/đột xuất; trách nhiệm; thái độ phục vụ; phối hợp; ứng dụng CNTT.',
  },
  {
    id: 'c3',
    code: 'I.3',
    title: 'Đổi mới, sáng tạo; dám nghĩ, dám làm, dám chịu trách nhiệm',
    maxScore: 10,
    description:
      'Sản phẩm/giải pháp sáng tạo; chủ động nhận trách nhiệm; quyết định trong thẩm quyền; tiên phong nhiệm vụ mới.',
  },
];

// Điều 8: Tiêu chí kết quả thực hiện nhiệm vụ - 70 điểm theo vị trí việc làm
export const TASK_CRITERIA_MANAGEMENT: CriterionDef[] = [
  {
    id: 'm1',
    code: 'II.1',
    title: 'Số lượng nhiệm vụ',
    maxScore: 15,
    description: 'Mức độ hoàn thành nhiệm vụ của đơn vị/lĩnh vực được Hiệu trưởng phân công.',
  },
  {
    id: 'm2',
    code: 'II.2',
    title: 'Chất lượng và hiệu quả',
    maxScore: 15,
    description: 'Chất lượng tham mưu, điều hành, kiểm tra, sản phẩm quản lý.',
  },
  {
    id: 'm3',
    code: 'II.3',
    title: 'Tiến độ',
    maxScore: 10,
    description: 'Đúng thời hạn, không để tồn đọng công việc do nguyên nhân chủ quan.',
  },
  {
    id: 'm4',
    code: 'II.4',
    title: 'Kết quả lĩnh vực/đơn vị phụ trách',
    maxScore: 15,
    description: 'Kết quả hoạt động của lĩnh vực phụ trách; mục tiêu, chỉ tiêu, nhiệm vụ theo kế hoạch.',
  },
  {
    id: 'm5',
    code: 'II.5',
    title: 'Tổ chức triển khai nhiệm vụ',
    maxScore: 10,
    description: 'Lập kế hoạch; phân công; chỉ đạo; kiểm tra; điều chỉnh; báo cáo; giải quyết vấn đề.',
  },
  {
    id: 'm6',
    code: 'II.6',
    title: 'Tập hợp, đoàn kết đội ngũ',
    maxScore: 5,
    description: 'Phối hợp, hỗ trợ, giải quyết công việc; xây dựng môi trường làm việc chuyên nghiệp.',
  },
];

export const TASK_CRITERIA_HEAD_CM: CriterionDef[] = [
  {
    id: 'hcm1',
    code: 'II.1',
    title: 'Hoàn thành kế hoạch công tác của tổ chuyên môn trong học kỳ',
    maxScore: 15,
    description: 'Kế hoạch tổ; biên bản sinh hoạt chuyên môn; báo cáo kết quả; hồ sơ chuyên môn.',
  },
  {
    id: 'hcm2',
    code: 'II.2',
    title: 'Chất lượng hoạt động chuyên môn, bồi dưỡng chuyên môn, kỷ luật dạy học',
    maxScore: 12,
    description: 'Chất lượng dự giờ, đánh giá giờ dạy, sinh hoạt chuyên môn theo cụm/chuyên đề; bồi dưỡng GV trong tổ.',
  },
  {
    id: 'hcm3',
    code: 'II.3',
    title: 'Kết quả tham mưu, hỗ trợ Ban Giám hiệu và phối hợp trong tổ',
    maxScore: 10,
    description: 'Chất lượng tham mưu chuyên môn; phối hợp thành viên trong tổ và các tổ/bộ phận liên quan.',
  },
  {
    id: 'hcm4',
    code: 'II.4',
    title: 'Kết quả thực hiện nhiệm vụ giảng dạy và các nhiệm vụ khác được phân công',
    maxScore: 15,
    description: 'Kết quả giảng dạy, chủ nhiệm (nếu có), phụ trách chuyên đề, hội thi, sáng kiến.',
  },
  {
    id: 'hcm5',
    code: 'II.5',
    title: 'Chất lượng, tính đúng hạn của sản phẩm đầu ra',
    maxScore: 10,
    description: 'Tỷ lệ nhiệm vụ đúng hạn; chất lượng hồ sơ, báo cáo, sản phẩm chuyên môn; tỷ lệ vượt mức.',
  },
  {
    id: 'hcm6',
    code: 'II.6',
    title: 'Công tác khác',
    maxScore: 8,
    description: 'Nhiệm vụ đột xuất, kiêm nhiệm, trực, sự kiện, hoạt động phong trào do Hiệu trưởng phân công.',
  },
];

export const TASK_CRITERIA_HEAD_VP: CriterionDef[] = [
  {
    id: 'hvp1',
    code: 'II.1',
    title: 'Hoàn thành kế hoạch công tác của tổ văn phòng trong học kỳ',
    maxScore: 15,
    description: 'Kế hoạch tổ; báo cáo kết quả; hồ sơ, sổ sách, chế độ báo cáo.',
  },
  {
    id: 'hvp2',
    code: 'II.2',
    title: 'Chất lượng công tác tham mưu, hành chính – văn thư, thống kê, lưu trữ',
    maxScore: 12,
    description: 'Chất lượng văn bản, hồ sơ, sổ sách, cơ sở dữ liệu, chế độ báo cáo; tính chính xác, kịp thời.',
  },
  {
    id: 'hvp3',
    code: 'II.3',
    title: 'Kết quả đảm bảo điều kiện phục vụ dạy học, hoạt động của nhà trường',
    maxScore: 12,
    description: 'Công tác tài chính, thiết bị, thư viện, thí nghiệm, y tế, bảo vệ, cơ sở vật chất.',
  },
  {
    id: 'hvp4',
    code: 'II.4',
    title: 'Công tác phối hợp, hỗ trợ giáo viên, học sinh, cha mẹ học sinh',
    maxScore: 10,
    description: 'Mức độ hỗ trợ, giải quyết yêu cầu; phản hồi của GV, HS, CMHS.',
  },
  {
    id: 'hvp5',
    code: 'II.5',
    title: 'Chất lượng, tính đúng hạn của sản phẩm đầu ra',
    maxScore: 12,
    description: 'Tỷ lệ nhiệm vụ đúng hạn; chất lượng sản phẩm; tỷ lệ nhiệm vụ vượt mức.',
  },
  {
    id: 'hvp6',
    code: 'II.6',
    title: 'Công tác khác',
    maxScore: 9,
    description: 'Nhiệm vụ đột xuất, kiêm nhiệm, trực, sự kiện, phong trào do Hiệu trưởng phân công.',
  },
];

export const TASK_CRITERIA_TEACHER: CriterionDef[] = [
  {
    id: 't1',
    code: 'II.1',
    title: 'Số lượng nhiệm vụ',
    maxScore: 20,
    description: 'Hoàn thành đủ nhiệm vụ, tiết dạy, hồ sơ, kiểm tra đánh giá, sinh hoạt chuyên môn, kiêm nhiệm.',
    evidenceExamples: 'Phân công; thời khóa biểu; kế hoạch; hồ sơ; dữ liệu hệ thống.',
  },
  {
    id: 't2',
    code: 'II.2',
    title: 'Chất lượng chuyên môn',
    maxScore: 30,
    description: 'Chất lượng dạy học; kiểm tra đánh giá; học liệu; thực hiện chương trình; tiến bộ của HS.',
    evidenceExamples: 'Kế hoạch bài dạy; ma trận/đề; học liệu; sản phẩm; kết quả kiểm tra chuyên môn.',
  },
  {
    id: 't3',
    code: 'II.3',
    title: 'Tiến độ',
    maxScore: 10,
    description: 'Đúng hạn, đúng quy trình; không để tồn đọng công việc do nguyên nhân chủ quan.',
    evidenceExamples: 'Lịch nộp hồ sơ; nhật ký; hệ thống quản lý; báo cáo.',
  },
  {
    id: 't4',
    code: 'II.4',
    title: 'Nhiệm vụ phát triển/đột xuất (hoặc Chủ nhiệm nếu là GVCN)',
    maxScore: 10,
    description: 'Bồi dưỡng, chuyên đề, chuyển đổi số, hoạt động giáo dục, nhiệm vụ đột xuất.',
    evidenceExamples: 'Chứng nhận; chuyên đề; sản phẩm số; biên bản; báo cáo.',
  },
];

// Điều 8.5: 5 tiểu mục GVCN nằm trong 10 điểm của tiêu chí II.4
export const HOMEROOM_SUBCRITERIA: CriterionDef[] = [
  {
    id: 'hr1',
    code: 'CN.1',
    title: 'Quản lý nền nếp, sĩ số, an toàn trường học; theo dõi học sinh',
    maxScore: 3,
    description: 'Sổ theo dõi; dữ liệu sĩ số; hồ sơ xử lý vụ việc.',
  },
  {
    id: 'hr2',
    code: 'CN.2',
    title: 'Phối hợp cha mẹ học sinh, giáo viên bộ môn và các lực lượng giáo dục',
    maxScore: 2,
    description: 'Thông báo; biên bản; nội dung phối hợp; minh chứng liên lạc.',
  },
  {
    id: 'hr3',
    code: 'CN.3',
    title: 'Tư vấn, hỗ trợ học sinh; theo dõi sự tiến bộ và HS hoàn cảnh khó khăn',
    maxScore: 2,
    description: 'Kế hoạch; phiếu theo dõi; hồ sơ hỗ trợ.',
  },
  {
    id: 'hr4',
    code: 'CN.4',
    title: 'Tổ chức hoạt động lớp, trải nghiệm, hướng nghiệp, giáo dục kỹ năng',
    maxScore: 2,
    description: 'Kế hoạch; hình ảnh/sản phẩm; báo cáo.',
  },
  {
    id: 'hr5',
    code: 'CN.5',
    title: 'Báo cáo, nhiệm vụ đột xuất của công tác chủ nhiệm',
    maxScore: 1,
    description: 'Báo cáo; nhiệm vụ được giao.',
  },
];

export const TASK_CRITERIA_STAFF: CriterionDef[] = [
  {
    id: 's1',
    code: 'II.1',
    title: 'Số lượng công việc',
    maxScore: 25,
    description: 'Hoàn thành hồ sơ, công việc và dịch vụ hỗ trợ theo vị trí việc làm.',
  },
  {
    id: 's2',
    code: 'II.2',
    title: 'Chất lượng/hiệu quả',
    maxScore: 25,
    description: 'Đúng quy trình, chính xác, an toàn, hiệu quả; phục vụ kịp thời người học và nhà trường.',
  },
  {
    id: 's3',
    code: 'II.3',
    title: 'Tiến độ',
    maxScore: 10,
    description: 'Đúng hạn; xử lý công việc thường xuyên và đột xuất.',
  },
  {
    id: 's4',
    code: 'II.4',
    title: 'Cải tiến, phối hợp, số hóa',
    maxScore: 10,
    description: 'Ứng dụng CNTT, cải tiến quy trình, phối hợp và đề xuất giải pháp.',
  },
];

export function getTaskCriteriaForRole(role: UserRole): CriterionDef[] {
  switch (role) {
    case 'principal':
    case 'vice_principal':
      return TASK_CRITERIA_MANAGEMENT;
    case 'head_cm':
    case 'deputy_cm':
      return TASK_CRITERIA_HEAD_CM;
    case 'head_vp':
    case 'deputy_vp':
      return TASK_CRITERIA_HEAD_VP;
    case 'staff':
      return TASK_CRITERIA_STAFF;
    case 'teacher':
    default:
      return TASK_CRITERIA_TEACHER;
  }
}

// Điều 13 & Điều 14: Tự động đề xuất mức xếp loại theo điểm và điều kiện
export function computeAutoRating(params: {
  totalScore: number;
  completedTasksPercent: number;
  onTimeTasksPercent: number;
  exceededTasksPercent: number;
  hasDisqualifyingViolation: boolean;
}): { rating: RatingLevel; reason: string } {
  const {
    totalScore,
    completedTasksPercent,
    onTimeTasksPercent,
    exceededTasksPercent,
    hasDisqualifyingViolation,
  } = params;

  if (hasDisqualifyingViolation) {
    return {
      rating: 'KHT',
      reason: 'Thuộc trường hợp loại trừ tại Điều 14 Quy chế (vi phạm kỷ luật/đạo đức/hậu quả nghiêm trọng).',
    };
  }
  if (totalScore < 50 || completedTasksPercent < 50) {
    return {
      rating: 'KHT',
      reason:
        totalScore < 50
          ? `Tổng điểm (${totalScore.toFixed(1)}) dưới 50 điểm.`
          : `Có trên 50% nhiệm vụ không hoàn thành (đạt ${completedTasksPercent}%).`,
    };
  }
  if (
    totalScore >= 90 &&
    completedTasksPercent >= 100 &&
    onTimeTasksPercent >= 100 &&
    exceededTasksPercent >= 30
  ) {
    return {
      rating: 'HTXS',
      reason: `Đạt ${totalScore.toFixed(1)}đ (≥90), hoàn thành 100% nhiệm vụ và ${exceededTasksPercent.toFixed(0)}% nhiệm vụ vượt mức (≥30%).`,
    };
  }
  if (totalScore >= 70 && completedTasksPercent >= 100 && onTimeTasksPercent >= 100) {
    return {
      rating: 'HTT',
      reason:
        totalScore >= 90
          ? `Đạt ${totalScore.toFixed(1)}đ nhưng tỷ lệ nhiệm vụ vượt mức (${exceededTasksPercent.toFixed(0)}%) chưa đủ 30% để xét HTXS.`
          : `Đạt ${totalScore.toFixed(1)}đ (70–<90), hoàn thành 100% nhiệm vụ đúng tiến độ.`,
    };
  }
  const latePercent = Math.max(0, 100 - onTimeTasksPercent);
  if (totalScore >= 50 && completedTasksPercent >= 100 && latePercent <= 20) {
    return {
      rating: 'HT',
      reason: `Đạt ${totalScore.toFixed(1)}đ (50–<70), hoàn thành 100% nhiệm vụ (trễ tiến độ ${latePercent.toFixed(0)}% ≤ 20%).`,
    };
  }
  return {
    rating: 'HT',
    reason: `Đạt ${totalScore.toFixed(1)}đ; cần rà soát lại tỷ lệ hoàn thành/đúng hạn theo Điều 13.`,
  };
}

// Điều 15: Kiểm soát trần 20% (hoặc 25%) HTXS theo từng nhóm A, B, C
export function checkHtxsQuota(
  records: Array<{ kpiGroup: KpiGroup; rating: RatingLevel | null }>,
  capPercent: 20 | 25 = 20
): Record<KpiGroup, { eligibleBase: number; maxHtxs: number; currentHtxs: number; exceeded: boolean }> {
  const result = {} as Record<
    KpiGroup,
    { eligibleBase: number; maxHtxs: number; currentHtxs: number; exceeded: boolean }
  >;

  (['A', 'B', 'C'] as KpiGroup[]).forEach((group) => {
    const groupItems = records.filter((r) => r.kpiGroup === group);
    const currentHtxs = groupItems.filter((r) => r.rating === 'HTXS').length;
    const eligibleBase = groupItems.filter((r) => r.rating === 'HTXS' || r.rating === 'HTT').length;
    const maxHtxs = Math.floor((eligibleBase * capPercent) / 100);
    // Nếu có người đạt HTT/HTXS nhưng floor ra 0 khi cap=20% và tổng < 5 thì cho phép tối đa theo quy định làm tròn hoặc cảnh báo
    result[group] = {
      eligibleBase,
      maxHtxs,
      currentHtxs,
      exceeded: currentHtxs > maxHtxs && eligibleBase > 0,
    };
  });

  return result;
}
