import { frappeFetch } from '@/lib/frappe-api';
import { getSession } from '@/lib/session';

type GetLoggedUserJson = { message?: string };
type ResourceListJson<T> = { data?: T[] };
type LeaveApplicationCreateJson = { data?: { name?: string } };

function parseFrappeError(body: string): string {
  try {
    const j = JSON.parse(body) as {
      message?: string;
      exception?: string;
      exc?: string;
      _server_messages?: string;
    };
    if (typeof j.message === 'string' && j.message.length < 500) {
      return j.message;
    }
    if (typeof j.exception === 'string') {
      return j.exception;
    }
    if (typeof j.exc === 'string') {
      return j.exc.split('\n')[0] ?? j.exc;
    }
  } catch {
    return body.slice(0, 200);
  }
  return 'Request failed';
}

async function getLoggedInUser(): Promise<string> {
  const res = await frappeFetch('/api/method/frappe.auth.get_logged_user', { method: 'GET' });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseFrappeError(text));
  }
  const json = JSON.parse(text) as GetLoggedUserJson;
  const u = typeof json.message === 'string' ? json.message.trim() : '';
  if (!u) {
    throw new Error('Could not resolve logged-in user.');
  }
  return u;
}

export async function getEmployee(): Promise<{ name: string }> {
  const session = await getSession();
  if (!session) {
    throw new Error('Not authenticated');
  }
  const fromSession = session.email?.trim();
  const user = fromSession && fromSession.length > 0 ? fromSession : await getLoggedInUser();
  const filters = encodeURIComponent(JSON.stringify([['user_id', '=', user]]));
  const res = await frappeFetch(
    `/api/resource/Employee?filters=${filters}&limit_page_length=1`,
    { method: 'GET' }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseFrappeError(text));
  }
  const json = JSON.parse(text) as ResourceListJson<{ name?: string }>;
  const id = json.data?.[0]?.name;
  if (!id) {
    throw new Error(`No Employee linked to user ${user}.`);
  }
  return { name: id };
}

export type HrmsLeaveDetailsMessage = {
  leave_allocation?: Record<string, unknown>;
  leave_approver?: string;
  lwps?: string[];
};

export async function getLeaveDetails(
  employee: string,
  date: string
): Promise<{ leaveTypes: { name: string }[] }> {
  const res = await frappeFetch(
    '/api/method/hrms.hr.doctype.leave_application.leave_application.get_leave_details',
    {
      method: 'POST',
      body: JSON.stringify({ employee, date }),
    }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseFrappeError(text));
  }
  const json = JSON.parse(text) as { message?: HrmsLeaveDetailsMessage };
  const msg = json.message;
  if (!msg || typeof msg !== 'object') {
    return { leaveTypes: [] };
  }
  const raw = Array.isArray(msg.lwps) ? msg.lwps : [];
  const leaveTypes = raw
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((name) => ({ name: name.trim() }));
  return { leaveTypes };
}

export async function getLeaveApprover(employee: string): Promise<string> {
  const res = await frappeFetch(
    '/api/method/hrms.hr.doctype.leave_application.leave_application.get_leave_approver',
    {
      method: 'POST',
      body: JSON.stringify({ employee }),
    }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseFrappeError(text));
  }
  const json = JSON.parse(text) as { message?: string };
  const name = typeof json.message === 'string' ? json.message.trim() : '';
  if (!name) {
    throw new Error('No leave approver returned for this employee.');
  }
  return name;
}

export type SubmitLeaveApplicationInput = {
  employee: string;
  leave_type: string;
  from_date: string;
  to_date: string;
  description: string;
  leave_approver: string;
};

export async function submitLeaveApplication(
  payload: SubmitLeaveApplicationInput
): Promise<{ name: string }> {
  const body = {
    employee: payload.employee,
    leave_type: payload.leave_type,
    from_date: payload.from_date,
    to_date: payload.to_date,
    description: payload.description,
    leave_approver: payload.leave_approver,
    status: 'Open',
    docstatus: 0,
  };
  const res = await frappeFetch(`/api/resource/${encodeURIComponent('Leave Application')}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseFrappeError(text));
  }
  const json = JSON.parse(text) as LeaveApplicationCreateJson;
  return { name: json.data?.name ?? '' };
}
