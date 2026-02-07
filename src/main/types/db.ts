export type QueryRow = {
  id?: number;
  query_ip: string;
  rpa_account_id?: string | null;
  account_host?: string | null;
  account_port?: string | null;
  account_user?: string | null;
  account_pass?: string | null;
  bridge_host?: string | null;
  bridge_port?: string | null;
  bridge_user?: string | null;
  bridge_pass?: string | null;
  created_at?: string | null;
  success?: boolean | number | null;
  error?: string | null;
};

export type WorkRow = {
  work_id: string;
  title: string;
  content: string;
  image_path: string;
  published_at: string;
  created_at?: string | null;
};

export type WorkViewRow = {
  id?: number;
  work_id: string;
  view_date: string;
  views: number;
  likes: number;
  created_at?: string | null;
};

export type AccountDailyRow = {
  id?: number;
  account_id: string;
  account_name: string;
  stat_date: string;
  follower_count: number;
  like_count: number;
  follow_count: number;
  created_at?: string | null;
};
