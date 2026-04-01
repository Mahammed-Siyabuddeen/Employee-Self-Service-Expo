import { frappeFetch } from '@/lib/frappe-api';

export const ATTENDANCE_PAGE_SIZE = 25;

export type AttendanceDoc = {
  name: string;
  attendance_date: string;
  status: string;
  employee_name?: string;
  in_time?: string | null;
  out_time?: string | null;
  working_hours?: number | null;
};

type ListResponse = { data?: Partial<AttendanceDoc>[] };
export type AttendanceMonthOverview = {
  monthLabel: string;
  presentCount: number;
  absentCount: number;
  totalCount: number;
};

function toYmd(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function monthLabel(d: Date): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d);
}

function parseErrorBody(text: string): string {
  try {
    const j = JSON.parse(text) as { message?: string; exception?: string };
    if (typeof j.message === 'string' && j.message.length && j.message.length < 400) {
      return j.message;
    }
    if (typeof j.exception === 'string') {
      return j.exception;
    }
  } catch {
    return text.slice(0, 180);
  }
  return 'Could not load attendance.';
}

export async function fetchAttendancePage(
  employeeId: string,
  limitStart: number
): Promise<AttendanceDoc[]> {
  const filters = encodeURIComponent(JSON.stringify([['employee', '=', employeeId]]));
  const fields = encodeURIComponent(
    JSON.stringify([
      'name',
      'attendance_date',
      'status',
      'employee_name',
      'in_time',
      'out_time',
      'working_hours',
    ])
  );
  const orderBy = encodeURIComponent('attendance_date desc');
  const res = await frappeFetch(
    `/api/resource/Attendance?filters=${filters}&fields=${fields}&order_by=${orderBy}&limit_start=${limitStart}&limit_page_length=${ATTENDANCE_PAGE_SIZE}`,
    { method: 'GET' }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseErrorBody(text));
  }
  const json = JSON.parse(text) as ListResponse;
  const raw = json.data ?? [];
  return raw
    .map((r, i) => {
      const name = typeof r.name === 'string' ? r.name : `row-${limitStart + i}`;
      const attendance_date =
        typeof r.attendance_date === 'string' ? r.attendance_date : '';
      const status = typeof r.status === 'string' ? r.status : '';
      return {
        name,
        attendance_date,
        status,
        employee_name: typeof r.employee_name === 'string' ? r.employee_name : undefined,
        in_time: r.in_time ?? null,
        out_time: r.out_time ?? null,
        working_hours: typeof r.working_hours === 'number' ? r.working_hours : null,
      };
    })
    .filter((r) => r.attendance_date.length > 0);
}

export async function fetchCurrentMonthOverview(
  employeeId: string
): Promise<AttendanceMonthOverview> {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const filters = encodeURIComponent(
    JSON.stringify([
      ['employee', '=', employeeId],
      ['attendance_date', '>=', toYmd(start)],
      ['attendance_date', '<=', toYmd(end)],
    ])
  );
  const fields = encodeURIComponent(JSON.stringify(['status']));
  const orderBy = encodeURIComponent('attendance_date desc');
  const res = await frappeFetch(
    `/api/resource/Attendance?filters=${filters}&fields=${fields}&order_by=${orderBy}&limit_start=0&limit_page_length=120`,
    { method: 'GET' }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseErrorBody(text));
  }
  const json = JSON.parse(text) as ListResponse;
  const statuses = (json.data ?? []).map((r) =>
    typeof r.status === 'string' ? r.status.toLowerCase() : ''
  );
  const presentCount = statuses.filter(
    (status) =>
      status.includes('present') || status.includes('work from home') || status.includes('half')
  ).length;
  const absentCount = statuses.filter(
    (status) => status.includes('absent') || status.includes('on leave')
  ).length;
  return {
    monthLabel: monthLabel(now),
    presentCount,
    absentCount,
    totalCount: statuses.length,
  };
}
