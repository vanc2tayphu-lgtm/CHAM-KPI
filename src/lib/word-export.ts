'use client';

import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertMillimetersToTwip,
} from 'docx';
import { saveAs } from 'file-saver';
import {
  COMMON_CRITERIA,
  RATING_LABELS,
  getTaskCriteriaForRole,
  type RatingLevel,
} from './kpi-config';
import type { EvaluationPeriod, KpiEvaluation, Profile, TaskDeclaration } from './types';

const FONT = 'Times New Roman';
const SIZE_13 = 26; // 13pt
const SIZE_12 = 24; // 12pt
const SIZE_14 = 28; // 14pt

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
};

function p(
  text: string,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
  }
) {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.LEFT,
    spacing: { before: opts?.spaceBefore ?? 40, after: opts?.spaceAfter ?? 40 },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: opts?.size ?? SIZE_13,
        bold: opts?.bold ?? false,
        italics: opts?.italic ?? false,
      }),
    ],
  });
}

function cell(
  text: string,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    size?: number;
    widthPct?: number;
  }
) {
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      p(text, {
        bold: opts?.bold,
        italic: opts?.italic,
        align: opts?.align,
        size: opts?.size ?? SIZE_12,
        spaceBefore: 20,
        spaceAfter: 20,
      }),
    ],
  });
}

function buildOfficialHeader(mauLabel: string, departmentName: string) {
  const now = new Date();
  const dateStr = `Tây Phú, ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
  return [
    p(mauLabel, { bold: true, align: AlignmentType.RIGHT, size: SIZE_12 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 42, type: WidthType.PERCENTAGE },
              children: [
                p('TRƯỜNG THCS TÂY PHÚ', { bold: true, align: AlignmentType.CENTER, size: SIZE_12 }),
                p(`TỔ: ${departmentName.toUpperCase()}`, {
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_12,
                }),
              ],
            }),
            new TableCell({
              width: { size: 58, type: WidthType.PERCENTAGE },
              children: [
                p('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', {
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_12,
                }),
                p('Độc lập - Tự do - Hạnh phúc', {
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_12,
                }),
                p(dateStr, { italic: true, align: AlignmentType.CENTER, size: SIZE_12 }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];
}

function createDoc(children: (Paragraph | Table)[], landscape = false) {
  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
              left: convertMillimetersToTwip(landscape ? 20 : 25),
              right: convertMillimetersToTwip(15),
            },
          },
        },
        children,
      },
    ],
  });
}

// ============================================================================
// MẪU 01: BẢNG KÊ KHAI NHIỆM VỤ VÀ KẾT QUẢ THỰC HIỆN CỦA VIÊN CHỨC
// ============================================================================
export async function exportMau01(
  profile: Profile,
  period: EvaluationPeriod,
  tasks: TaskDeclaration[]
) {
  const deptName = profile.department?.name ?? 'Chuyên môn';
  const rows = [
    new TableRow({
      tableHeader: true,
      children: [
        cell('STT', { bold: true, align: AlignmentType.CENTER, widthPct: 5 }),
        cell('Tên nhiệm vụ/sản phẩm công việc', { bold: true, align: AlignmentType.CENTER, widthPct: 22 }),
        cell('Sản phẩm đầu ra', { bold: true, align: AlignmentType.CENTER, widthPct: 16 }),
        cell('Thời hạn hoàn thành', { bold: true, align: AlignmentType.CENTER, widthPct: 11 }),
        cell('Kết quả thực hiện', { bold: true, align: AlignmentType.CENTER, widthPct: 18 }),
        cell('% hoàn thành', { bold: true, align: AlignmentType.CENTER, widthPct: 8 }),
        cell('Minh chứng', { bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
        cell('Ghi chú (vượt mức/nổi trội)', { bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
      ],
    }),
    ...(tasks.length > 0
      ? tasks.map(
          (t, i) =>
            new TableRow({
              children: [
                cell(String(i + 1), { align: AlignmentType.CENTER }),
                cell(t.task_name),
                cell(t.expected_output ?? ''),
                cell(t.due_date ?? '', { align: AlignmentType.CENTER }),
                cell(t.actual_result ?? ''),
                cell(`${t.completion_percent}%`, { align: AlignmentType.CENTER }),
                cell(t.evidence_name ?? (t.evidence_url ? 'Đã đính kèm' : '')),
                cell(t.is_exceeded ? `Vượt mức${t.note ? `: ${t.note}` : ''}` : (t.note ?? '')),
              ],
            })
        )
      : [
          new TableRow({
            children: [cell('1', { align: AlignmentType.CENTER }), cell(''), cell(''), cell(''), cell(''), cell(''), cell(''), cell('')],
          }),
        ]),
  ];

  const doc = createDoc(
    [
      ...buildOfficialHeader('Mẫu số 01', deptName),
      p('BẢNG KÊ KHAI NHIỆM VỤ VÀ KẾT QUẢ THỰC HIỆN CỦA VIÊN CHỨC', {
        bold: true,
        align: AlignmentType.CENTER,
        size: SIZE_14,
        spaceBefore: 160,
      }),
      p(`Kỳ đánh giá: ${period.name} (${period.months_label})`, {
        italic: true,
        align: AlignmentType.CENTER,
        spaceAfter: 120,
      }),
      p(`Họ và tên: ${profile.full_name}`),
      p(`Chức vụ, nhiệm vụ: ${profile.position_title}`, { spaceAfter: 120 }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: THIN_BORDERS,
        rows,
      }),
      p('Người kê khai', { bold: true, align: AlignmentType.RIGHT, spaceBefore: 240, spaceAfter: 400 }),
      p(profile.full_name, { bold: true, align: AlignmentType.RIGHT }),
    ],
    true
  );

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Mau_01_${profile.full_name}_${period.quarter_code}.docx`);
}

// ============================================================================
// MẪU 02 / 03 / 04: BẢNG ĐÁNH GIÁ THEO KPI (Dùng chung khung bảng 7 cột chuẩn)
// ============================================================================
async function exportKpiScoreSheet(
  mauNumber: '02' | '03' | '04',
  title: string,
  signerLabel: string,
  signerName: string,
  profile: Profile,
  period: EvaluationPeriod,
  evaluation: KpiEvaluation
) {
  const deptName = profile.department?.name ?? 'Chuyên môn';
  const taskCriteria = getTaskCriteriaForRole(profile.role);

  const sumCommonSelf = COMMON_CRITERIA.reduce((s, c) => s + (evaluation.common_scores[c.id]?.self ?? 0), 0);
  const sumCommonTeam = COMMON_CRITERIA.reduce((s, c) => s + (evaluation.common_scores[c.id]?.team ?? 0), 0);
  const sumCommonPrincipal = COMMON_CRITERIA.reduce((s, c) => s + (evaluation.common_scores[c.id]?.principal ?? 0), 0);
  const sumCommonFinal = COMMON_CRITERIA.reduce((s, c) => s + (evaluation.common_scores[c.id]?.final ?? 0), 0);

  const sumTaskSelf = taskCriteria.reduce((s, c) => s + (evaluation.task_scores[c.id]?.self ?? 0), 0);
  const sumTaskTeam = taskCriteria.reduce((s, c) => s + (evaluation.task_scores[c.id]?.team ?? 0), 0);
  const sumTaskPrincipal = taskCriteria.reduce((s, c) => s + (evaluation.task_scores[c.id]?.principal ?? 0), 0);
  const sumTaskFinal = taskCriteria.reduce((s, c) => s + (evaluation.task_scores[c.id]?.final ?? 0), 0);

  const rows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        cell('STT', { bold: true, align: AlignmentType.CENTER, widthPct: 6 }),
        cell('Tiêu chí', { bold: true, align: AlignmentType.CENTER, widthPct: 34 }),
        cell('Điểm tối đa', { bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
        cell('Điểm tự chấm', { bold: true, align: AlignmentType.CENTER, widthPct: 12 }),
        cell('Ý kiến tập thể', { bold: true, align: AlignmentType.CENTER, widthPct: 13 }),
        cell('Ý kiến người đứng đầu', { bold: true, align: AlignmentType.CENTER, widthPct: 13 }),
        cell('Điểm chính thức', { bold: true, align: AlignmentType.CENTER, widthPct: 12 }),
      ],
    }),
    new TableRow({
      children: [
        cell('I', { bold: true, align: AlignmentType.CENTER }),
        cell('Tiêu chuẩn chung', { bold: true }),
        cell('30', { bold: true, align: AlignmentType.CENTER }),
        cell(sumCommonSelf ? sumCommonSelf.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
        cell(sumCommonTeam ? sumCommonTeam.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
        cell(sumCommonPrincipal ? sumCommonPrincipal.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
        cell(sumCommonFinal ? sumCommonFinal.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
      ],
    }),
    ...COMMON_CRITERIA.map((c, idx) => {
      const sc = evaluation.common_scores[c.id];
      return new TableRow({
        children: [
          cell(String(idx + 1), { align: AlignmentType.CENTER }),
          cell(c.title),
          cell(String(c.maxScore), { align: AlignmentType.CENTER }),
          cell(sc?.self ? String(sc.self) : '', { align: AlignmentType.CENTER }),
          cell(sc?.team ? String(sc.team) : '', { align: AlignmentType.CENTER }),
          cell(sc?.principal ? String(sc.principal) : '', { align: AlignmentType.CENTER }),
          cell(sc?.final ? String(sc.final) : '', { align: AlignmentType.CENTER }),
        ],
      });
    }),
    new TableRow({
      children: [
        cell('II', { bold: true, align: AlignmentType.CENTER }),
        cell('Kết quả thực hiện chức trách, nhiệm vụ được giao', { bold: true }),
        cell('70', { bold: true, align: AlignmentType.CENTER }),
        cell(sumTaskSelf ? sumTaskSelf.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
        cell(sumTaskTeam ? sumTaskTeam.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
        cell(sumTaskPrincipal ? sumTaskPrincipal.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
        cell(sumTaskFinal ? sumTaskFinal.toFixed(1) : '', { bold: true, align: AlignmentType.CENTER }),
      ],
    }),
    ...taskCriteria.map((c, idx) => {
      const sc = evaluation.task_scores[c.id];
      return new TableRow({
        children: [
          cell(String(idx + 1), { align: AlignmentType.CENTER }),
          cell(c.title),
          cell(String(c.maxScore), { align: AlignmentType.CENTER }),
          cell(sc?.self ? String(sc.self) : '', { align: AlignmentType.CENTER }),
          cell(sc?.team ? String(sc.team) : '', { align: AlignmentType.CENTER }),
          cell(sc?.principal ? String(sc.principal) : '', { align: AlignmentType.CENTER }),
          cell(sc?.final ? String(sc.final) : '', { align: AlignmentType.CENTER }),
        ],
      });
    }),
    new TableRow({
      children: [
        cell('', { bold: true }),
        cell('Tổng điểm', { bold: true }),
        cell('100', { bold: true, align: AlignmentType.CENTER }),
        cell(evaluation.total_self_score ? evaluation.total_self_score.toFixed(1) : '', {
          bold: true,
          align: AlignmentType.CENTER,
        }),
        cell(evaluation.total_team_score ? evaluation.total_team_score.toFixed(1) : '', {
          bold: true,
          align: AlignmentType.CENTER,
        }),
        cell('', { bold: true, align: AlignmentType.CENTER }),
        cell(evaluation.total_official_score ? evaluation.total_official_score.toFixed(1) : '', {
          bold: true,
          align: AlignmentType.CENTER,
        }),
      ],
    }),
  ];

  const doc = createDoc([
    ...buildOfficialHeader(`Mẫu số ${mauNumber}`, deptName),
    p(title, { bold: true, align: AlignmentType.CENTER, size: SIZE_14, spaceBefore: 160 }),
    p(`Kỳ đánh giá: ${period.name}`, { italic: true, align: AlignmentType.CENTER, spaceAfter: 100 }),
    p(`Họ và tên: ${profile.full_name}`),
    p(`Chức vụ, nhiệm vụ: ${profile.position_title}`, { spaceAfter: 100 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: THIN_BORDERS,
      rows,
    }),
    ...(evaluation.team_meeting_minutes
      ? [p(`Ý kiến tập thể tổ: ${evaluation.team_meeting_minutes}`, { spaceBefore: 100 })]
      : []),
    ...(evaluation.principal_comment
      ? [p(`Nhận xét của Hiệu trưởng: ${evaluation.principal_comment}`, { spaceBefore: 60 })]
      : []),
    ...(signerLabel
      ? [
          p(signerLabel, { bold: true, align: AlignmentType.RIGHT, spaceBefore: 200, spaceAfter: 360 }),
          p(signerName, { bold: true, align: AlignmentType.RIGHT }),
        ]
      : []),
  ]);

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Mau_${mauNumber}_${profile.full_name}_${period.quarter_code}.docx`);
}

export const exportMau02 = (profile: Profile, period: EvaluationPeriod, ev: KpiEvaluation) =>
  exportKpiScoreSheet(
    '02',
    'BẢNG TỰ ĐÁNH GIÁ KẾT QUẢ THỰC HIỆN NHIỆM VỤ THEO KPI',
    'NGƯỜI TỰ ĐÁNH GIÁ',
    profile.full_name,
    profile,
    period,
    ev
  );

export const exportMau03 = (profile: Profile, period: EvaluationPeriod, ev: KpiEvaluation) =>
  exportKpiScoreSheet(
    '03',
    'PHIẾU BIỂU QUYẾT ĐÁNH GIÁ KẾT QUẢ THỰC HIỆN NHIỆM VỤ THEO KPI ĐỐI VỚI CÁ NHÂN CỦA TỔ',
    '',
    '',
    profile,
    period,
    ev
  );

export const exportMau04 = (
  profile: Profile,
  period: EvaluationPeriod,
  ev: KpiEvaluation,
  headName = 'Tổ trưởng'
) =>
  exportKpiScoreSheet(
    '04',
    'BẢNG TỔNG HỢP ĐÁNH GIÁ KẾT QUẢ THỰC HIỆN NHIỆM VỤ THEO KPI ĐỐI VỚI CÁ NHÂN CỦA TỔ',
    'TỔ TRƯỞNG',
    headName,
    profile,
    period,
    ev
  );

// ============================================================================
// MẪU 05: TỔNG HỢP KẾT QUẢ ĐÁNH GIÁ VÀ ĐỀ XUẤT XẾP LOẠI
// ============================================================================
export async function exportMau05(
  departmentName: string,
  period: EvaluationPeriod,
  evaluations: KpiEvaluation[],
  signerName = 'Hồ Minh Triều'
) {
  const formatRating = (r: RatingLevel | null) => (r ? RATING_LABELS[r] : '');

  const rows = [
    new TableRow({
      tableHeader: true,
      children: [
        cell('STT', { bold: true, align: AlignmentType.CENTER, widthPct: 5 }),
        cell('Họ và tên', { bold: true, align: AlignmentType.CENTER, widthPct: 16 }),
        cell('Chức vụ, đơn vị công tác', { bold: true, align: AlignmentType.CENTER, widthPct: 18 }),
        cell('Cá nhân tự đề xuất mức xếp loại', { bold: true, align: AlignmentType.CENTER, widthPct: 15 }),
        cell('Tổ đề xuất mức xếp loại', { bold: true, align: AlignmentType.CENTER, widthPct: 15 }),
        cell(
          'Tóm tắt căn cứ, cơ sở lý do (trường hợp HTXS hoặc KHT hoặc nội dung khác)',
          { bold: true, align: AlignmentType.CENTER, widthPct: 18 }
        ),
        cell('Đề xuất nội dung liên quan công tác cán bộ (nếu có)', {
          bold: true,
          align: AlignmentType.CENTER,
          widthPct: 13,
        }),
      ],
    }),
    ...evaluations.map(
      (ev, i) =>
        new TableRow({
          children: [
            cell(String(i + 1), { align: AlignmentType.CENTER }),
            cell(ev.profile?.full_name ?? ''),
            cell(`${ev.profile?.position_title ?? ''} - ${ev.profile?.department?.name ?? ''}`),
            cell(formatRating(ev.self_rating)),
            cell(formatRating(ev.official_rating ?? ev.team_rating)),
            cell(ev.rating_basis_summary ?? ''),
            cell(ev.cadre_proposal ?? ''),
          ],
        })
    ),
  ];

  const doc = createDoc(
    [
      ...buildOfficialHeader('Mẫu số 05', departmentName),
      p(`TỔNG HỢP KẾT QUẢ ĐÁNH GIÁ VÀ ĐỀ XUẤT XẾP LOẠI ${period.name.toUpperCase()}`, {
        bold: true,
        align: AlignmentType.CENTER,
        size: SIZE_14,
        spaceBefore: 160,
      }),
      p('ĐỐI VỚI VIÊN CHỨC, NGƯỜI LAO ĐỘNG', {
        bold: true,
        align: AlignmentType.CENTER,
        size: SIZE_13,
        spaceAfter: 140,
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: THIN_BORDERS,
        rows,
      }),
      p('NGƯỜI LẬP BẢNG / TỔ TRƯỞNG', {
        bold: true,
        align: AlignmentType.RIGHT,
        spaceBefore: 240,
        spaceAfter: 400,
      }),
      p(signerName, { bold: true, align: AlignmentType.RIGHT }),
    ],
    true
  );

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Mau_05_Tong_hop_${departmentName}_${period.quarter_code}.docx`);
}
