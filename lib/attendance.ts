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
