import type { KpiGroup, RatingLevel, ScoreEntry, UserRole } from './kpi-config';

export interface Department {
  id: string;
  name: string;
  group_type: KpiGroup;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  employee_code: string | null;
  department_id: string | null;
  department?: Department | null;
  role: UserRole;
  kpi_group: KpiGroup;
  position_title: string;
  is_homeroom_teacher: boolean;
  is_active: boolean;
}

export interface EvaluationPeriod {
  id: string;
  school_year: string;
  quarter_code: string;
  name: string;
  months_label: string;
  deadline: string;
  status: 'upcoming' | 'open' | 'reviewing' | 'published' | 'locked';
  unit_rating: RatingLevel;
  htxs_cap_percent: 20 | 25;
  note: string | null;
}

export interface KpiEvaluation {
  id: string;
  period_id: string;
  user_id: string;
  profile?: Profile;
  workflow_step: number;
  common_scores: Record<string, ScoreEntry>;
  task_scores: Record<string, ScoreEntry>;
  homeroom_subscores: Record<string, ScoreEntry>;
  total_self_score: number;
  total_team_score: number;
  total_official_score: number;
  self_rating: RatingLevel | null;
  team_rating: RatingLevel | null;
  official_rating: RatingLevel | null;
  has_disqualifying_violation: boolean;
  exceeded_tasks_percent: number;
  completed_tasks_percent: number;
  on_time_tasks_percent: number;
  team_meeting_minutes: string | null;
  principal_comment: string | null;
  party_cell_conclusion: string | null;
  rating_basis_summary: string | null;
  cadre_proposal: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  published_at: string | null;
  updated_at: string;
}

export interface TaskDeclaration {
  id: string;
  evaluation_id: string;
  order_index: number;
  task_name: string;
  expected_output: string | null;
  due_date: string | null;
  actual_result: string | null;
  completion_percent: number;
  is_on_time: boolean;
  is_exceeded: boolean;
  evidence_url: string | null;
  evidence_name: string | null;
  note: string | null;
}

export interface Appeal {
  id: string;
  evaluation_id: string;
  user_id: string;
  reason: string;
  evidence_url: string | null;
  status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
  resolution_note: string | null;
  created_at: string;
  resolved_at: string | null;
}
