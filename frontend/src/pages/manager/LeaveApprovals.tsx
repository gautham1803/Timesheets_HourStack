import React, { useState } from 'react';

import { showToast } from '@/components/ui/Toast';
import { useManagerLeaveRequests, useTeamLeaveCalendar, useUpdateLeaveStatus } from '@/hooks/useLeave';

export default function LeaveApprovals() {
  const year = new Date().getFullYear();
  const [statusFilter, setStatusFilter] = useState('');
  const { data: requests = [] } = useManagerLeaveRequests(year, statusFilter || undefined);
  const { data: teamCalendar = [] } = useTeamLeaveCalendar(year);
  const updateStatus = useUpdateLeaveStatus();

  const handleDecision = async (id: string, status: 'approved' | 'rejected') => {
    const manager_comment = status === 'rejected' ? window.prompt('Reason for rejection') || '' : 'Approved';
    if (status === 'rejected' && !manager_comment) return;
    await updateStatus.mutateAsync({ id, status, manager_comment });
    showToast(`Leave ${status}`, 'success');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Leave Approvals</h1>
          <p className="text-caption" style={{ margin: 0 }}>Approve or reject team leave requests</p>
        </div>
        <select className="input" style={{ maxWidth: 200, height: 38 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0, marginBottom: 24 }}>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Type</th>
              <th>Range</th>
              <th>Days</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{request.user_name}</td>
                <td>{request.leave_type}</td>
                <td>{request.start_date} to {request.end_date}</td>
                <td>{request.duration_days}</td>
                <td>{request.status}</td>
                <td>
                  {request.status === 'pending' && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn" style={{ background: '#16a34a', color: '#fff' }} onClick={() => handleDecision(request.id, 'approved')}>Approve</button>
                      <button className="btn btn-danger" onClick={() => handleDecision(request.id, 'rejected')}>Reject</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2 className="text-h2" style={{ marginBottom: 16 }}>Team Leave Calendar</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {teamCalendar.map((leave) => (
            <div key={leave.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}>
              <span>{leave.user_name} · {leave.leave_type}</span>
              <span>{leave.start_date} to {leave.end_date} · {leave.status}</span>
            </div>
          ))}
          {teamCalendar.length === 0 && <div className="text-caption">No team leave logged for this year.</div>}
        </div>
      </div>
    </div>
  );
}
