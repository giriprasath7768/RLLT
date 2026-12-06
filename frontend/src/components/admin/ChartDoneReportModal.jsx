import React from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';

export const formatSessionTimestamp = (isoStr) => {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    return d.toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

const formatRoleLabel = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'super_admin') return 'Super Admin';
    if (r === 'admin') return 'Admin';
    if (r === 'leader') return 'Leader';
    if (r === 'ttom_user') return 'TTOM User';
    return 'Student';
};

const ChartDoneReportModal = ({
    visible,
    onHide,
    chartName,
    moduleVal,
    facetVal,
    phaseVal,
    dayNum,
    startTime,
    records = [],
    isLoading = false,
    onOpenChartStudents = null,
    onOpenFullReport = null
}) => {
    const handleExportCsv = () => {
        const headers = [
            'S.No',
            'Student Name',
            'Email',
            'Day',
            'Login Time',
            'Logout Time',
            'Program Start Time',
            'Done Time',
            'Duration Spent',
            'Marked By',
            'Role'
        ];
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = records.map((r, idx) => [
            idx + 1,
            r.student_name || '',
            r.student_email || '',
            `Day ${r.day || dayNum}`,
            r.login_time ? formatSessionTimestamp(r.login_time) : 'N/A',
            r.logout_time
                ? formatSessionTimestamp(r.logout_time)
                : r.session_status === 'active'
                ? 'Active (Logged In)'
                : 'N/A',
            r.start_time || startTime || 'N/A',
            r.done_at ? formatSessionTimestamp(r.done_at) : r.done_time || 'N/A',
            r.duration_display || '0 Mins',
            r.marked_by_name || '',
            formatRoleLabel(r.marked_by_role)
        ]);
        const csv = [headers.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Done_Report_${String(chartName || 'Chart').replace(/[^a-zA-Z0-9_-]/g, '_')}_Day${dayNum || 'All'}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handlePrintReport = () => {
        const rowsHtml = records
            .map((r, idx) => {
                const loginTxt = r.login_time ? formatSessionTimestamp(r.login_time) : '—';
                const logoutTxt = r.logout_time
                    ? formatSessionTimestamp(r.logout_time)
                    : r.session_status === 'active'
                    ? 'Active (Logged In)'
                    : '—';
                const doneTxt = r.done_at ? formatSessionTimestamp(r.done_at) : r.done_time || '—';
                return `
                    <tr>
                        <td>${idx + 1}</td>
                        <td><strong>${r.student_name || ''}</strong><br/><span style="color:#64748b;font-size:11px;">${r.student_email || ''}</span></td>
                        <td>Day ${r.day || dayNum}</td>
                        <td>${loginTxt}</td>
                        <td>${logoutTxt}</td>
                        <td>${doneTxt}</td>
                        <td><strong>${r.duration_display || '0 Mins'}</strong></td>
                        <td>${r.marked_by_name || '—'} (${formatRoleLabel(r.marked_by_role)})</td>
                    </tr>
                `;
            })
            .join('');

        const win = window.open('', '_blank', 'width=1000,height=720');
        if (!win) return;
        win.document.write(`
            <html>
            <head>
                <title>Done Report - ${chartName || 'Reading Plan'}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
                    h1 { margin: 0 0 6px; color: #0B2149; font-size: 22px; }
                    .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
                    table { width: 100%; border-collapse: collapse; font-size: 12px; }
                    th { background: #0B2149; color: #fff; padding: 10px 8px; text-align: left; }
                    td { border-bottom: 1px solid #e2e8f0; padding: 9px 8px; vertical-align: top; }
                    tr:nth-child(even) { background: #f8fafc; }
                </style>
            </head>
            <body>
                <h1>Completion (Done) Report</h1>
                <div class="meta">
                    <strong>Chart:</strong> ${chartName || 'Reading Plan Chart'} &nbsp;|&nbsp;
                    <strong>MDL ${moduleVal || 5} / FCT ${facetVal || 2} / PHS ${phaseVal || 1}</strong> &nbsp;|&nbsp;
                    <strong>Day:</strong> ${dayNum || 'All'} &nbsp;|&nbsp;
                    <strong>Program Start Time:</strong> ${startTime || '—'}
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Student Name</th>
                            <th>Day</th>
                            <th>Login Time</th>
                            <th>Logout Time</th>
                            <th>Done Time</th>
                            <th>Duration Spent</th>
                            <th>Marked By</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center;padding:20px;">No completion records found.</td></tr>'}</tbody>
                </table>
            </body>
            </html>
        `);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 250);
    };

    return (
        <Dialog
            visible={visible}
            onHide={onHide}
            modal
            breakpoints={{ '960px': '85vw', '641px': '95vw' }}
            className="custom-admin-dialog max-w-5xl w-full"
            showHeader={false}
            contentClassName="rounded-3xl overflow-hidden bg-[#060238] p-0"
        >
            <div className="p-4 sm:p-6">
                <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-gray-200 p-6 sm:p-8">
                    <div className="flex justify-between items-start gap-3 mb-6 border-b border-gray-100 pb-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-xl font-bold text-gray-800 m-0 flex items-center gap-2">
                                    <i className="pi pi-file-check text-emerald-600"></i>
                                    <span>Done Completion Report</span>
                                </h2>
                                {dayNum ? (
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                                        Day {dayNum}
                                    </span>
                                ) : null}
                            </div>
                            <div className="text-xs sm:text-sm text-gray-500 mt-1">
                                {chartName || 'Reading Plan Chart'} • MDL {moduleVal || 5} | FCT {facetVal || 2} | PHS {phaseVal || 1}
                                {startTime ? ` • Program Start Time: ${startTime}` : ''}
                            </div>
                        </div>
                        <Button
                            icon="pi pi-times"
                            rounded
                            text
                            severity="secondary"
                            aria-label="Close"
                            onClick={onHide}
                            className="w-8 h-8 p-0 shrink-0"
                        />
                    </div>

                    {isLoading ? (
                        <div className="py-12 flex flex-col items-center justify-center text-gray-500">
                            <i className="pi pi-spin pi-spinner text-3xl text-[#060238] mb-2"></i>
                            <span className="text-sm font-semibold">Generating Done Report...</span>
                        </div>
                    ) : records.length === 0 ? (
                        <div className="py-12 text-center text-gray-500 text-sm font-medium">
                            No Done records found for this day yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-xl border border-gray-200">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                    <tr className="bg-[#060238] text-white text-[11px] uppercase tracking-wider">
                                        <th className="py-3 px-3 font-bold">#</th>
                                        <th className="py-3 px-3 font-bold">Student Name</th>
                                        <th className="py-3 px-3 font-bold">Login Time</th>
                                        <th className="py-3 px-3 font-bold">Logout Time</th>
                                        <th className="py-3 px-3 font-bold">Done Time</th>
                                        <th className="py-3 px-3 font-bold">Duration Spent</th>
                                        <th className="py-3 px-3 font-bold">Marked By</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {records.map((r, idx) => (
                                        <tr key={r.id || `${r.student_id}_${idx}`} className="hover:bg-gray-50">
                                            <td className="py-3 px-3 font-semibold text-gray-500">{idx + 1}</td>
                                            <td className="py-3 px-3">
                                                <div className="font-bold text-gray-800">{r.student_name}</div>
                                                {r.student_email && (
                                                    <div className="text-[11px] text-gray-500">{r.student_email}</div>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap font-medium text-gray-700">
                                                {r.login_time ? formatSessionTimestamp(r.login_time) : '—'}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                {r.logout_time ? (
                                                    <span className="font-medium text-gray-700">
                                                        {formatSessionTimestamp(r.logout_time)}
                                                    </span>
                                                ) : r.session_status === 'active' ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                        Active (Logged In)
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap font-bold text-emerald-700">
                                                {r.done_at ? formatSessionTimestamp(r.done_at) : r.done_time || '—'}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs">
                                                    {r.duration_display || '0 Mins'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-xs">
                                                <div className="font-semibold text-gray-800">{r.marked_by_name || '—'}</div>
                                                <div className="text-[11px] text-gray-500">
                                                    {formatRoleLabel(r.marked_by_role)}
                                                    {r.is_bulk ? ' • Bulk' : ''}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-gray-100">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                label="Print Report"
                                icon="pi pi-print"
                                disabled={records.length === 0}
                                onClick={handlePrintReport}
                                className="bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 w-auto px-4 h-10 shadow-sm transition-colors"
                            />
                            <Button
                                label="Export CSV"
                                icon="pi pi-download"
                                disabled={records.length === 0}
                                onClick={handleExportCsv}
                                className="bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-600 w-auto px-4 h-10 shadow-sm transition-colors"
                            />
                            {onOpenChartStudents && (
                                <Button
                                    label="Chart Students"
                                    icon="pi pi-users"
                                    onClick={onOpenChartStudents}
                                    className="bg-indigo-600 text-white hover:bg-indigo-700 border border-indigo-600 w-auto px-4 h-10 shadow-sm transition-colors"
                                />
                            )}
                            {onOpenFullReport && (
                                <Button
                                    label="Student Chart Report"
                                    icon="pi pi-chart-bar"
                                    onClick={onOpenFullReport}
                                    className="bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 w-auto px-4 h-10 shadow-sm transition-colors"
                                />
                            )}
                        </div>
                        <Button
                            label="Close"
                            onClick={onHide}
                            className="bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 w-auto px-6 h-10 shadow-sm transition-colors"
                        />
                    </div>
                </div>
            </div>
        </Dialog>
    );
};

export default ChartDoneReportModal;
