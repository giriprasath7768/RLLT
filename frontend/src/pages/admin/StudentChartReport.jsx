import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { Toast } from 'primereact/toast';
import { formatSessionTimestamp } from '../../components/admin/ChartDoneReportModal';

const formatRoleLabel = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'super_admin') return 'Super Admin';
    if (r === 'admin') return 'Admin';
    if (r === 'leader') return 'Leader';
    if (r === 'ttom_user') return 'TTOM User';
    return 'Student';
};

const formatMinutesSummary = (minsVal) => {
    const m = Math.round(Number(minsVal) || 0);
    if (m <= 0) return '0 Mins';
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h > 0 && rem > 0) return `${h} Hr ${rem} Mins`;
    if (h > 0) return `${h} Hr`;
    return `${rem} Mins`;
};

const StudentChartReport = () => {
    const toast = useRef(null);
    const host = 'http://' + window.location.hostname + ':8000';

    const [records, setRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedChartFilter, setSelectedChartFilter] = useState('all');
    const [selectedDayFilter, setSelectedDayFilter] = useState('all');
    const [modeFilter, setModeFilter] = useState('all'); // 'all' | 'bulk' | 'single'

    const fetchReport = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await axios.get(`${host}/api/charts/student-chart-report`, {
                withCredentials: true
            });
            setRecords(Array.isArray(res.data?.records) ? res.data.records : []);
        } catch (err) {
            console.error('Error loading Student Chart Report:', err);
            toast.current?.show({
                severity: 'error',
                summary: 'Load Failed',
                detail: err.response?.data?.detail || 'Could not load Student Chart Report.',
                life: 3500
            });
        } finally {
            setIsLoading(false);
        }
    }, [host]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const uniqueCharts = useMemo(() => {
        const map = new Map();
        records.forEach((r) => {
            if (r.chart_id && !map.has(r.chart_id)) {
                map.set(r.chart_id, r.chart_name || r.chart_id);
            }
        });
        return [...map.entries()].map(([id, name]) => ({ id, name }));
    }, [records]);

    const uniqueDays = useMemo(() => {
        const set = new Set();
        records.forEach((r) => {
            if (r.day) set.add(Number(r.day));
        });
        return [...set].sort((a, b) => a - b);
    }, [records]);

    const filteredRecords = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return records.filter((r) => {
            if (selectedChartFilter !== 'all' && r.chart_id !== selectedChartFilter) return false;
            if (selectedDayFilter !== 'all' && Number(r.day) !== Number(selectedDayFilter)) return false;
            if (modeFilter === 'bulk' && !r.is_bulk) return false;
            if (modeFilter === 'single' && r.is_bulk) return false;
            if (!q) return true;
            return (
                (r.student_name || '').toLowerCase().includes(q) ||
                (r.student_email || '').toLowerCase().includes(q) ||
                (r.enrollment_number || '').toLowerCase().includes(q) ||
                (r.chart_name || '').toLowerCase().includes(q) ||
                (r.marked_by_name || '').toLowerCase().includes(q) ||
                (r.group_name || '').toLowerCase().includes(q) ||
                (r.location_name || '').toLowerCase().includes(q)
            );
        });
    }, [records, searchQuery, selectedChartFilter, selectedDayFilter, modeFilter]);

    const stats = useMemo(() => {
        const stuSet = new Set(filteredRecords.map((r) => r.student_id));
        const chartSet = new Set(filteredRecords.map((r) => r.chart_id));
        const totalMins = filteredRecords.reduce((acc, r) => acc + (Number(r.duration_minutes) || 0), 0);
        const avgMins = filteredRecords.length > 0 ? totalMins / filteredRecords.length : 0;
        return {
            totalRecords: filteredRecords.length,
            uniqueStudents: stuSet.size,
            uniqueCharts: chartSet.size,
            avgDurationDisplay: formatMinutesSummary(avgMins)
        };
    }, [filteredRecords]);

    const handleExportCsv = () => {
        const headers = [
            'S.No',
            'Student Name',
            'Enrollment #',
            'Email',
            'Chart Name',
            'Module',
            'Facet',
            'Phase',
            'Day',
            'Login Time',
            'Logout Time',
            'Program Start Time',
            'Done Time',
            'Duration Spent',
            'Marked By',
            'Marked By Role',
            'Mode'
        ];
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = filteredRecords.map((r, idx) => [
            idx + 1,
            r.student_name || '',
            r.enrollment_number || '',
            r.student_email || '',
            r.chart_name || '',
            r.module,
            r.facet,
            r.phase,
            `Day ${r.day}`,
            r.login_time ? formatSessionTimestamp(r.login_time) : 'N/A',
            r.logout_time
                ? formatSessionTimestamp(r.logout_time)
                : r.session_status === 'active'
                ? 'Active (Logged In)'
                : 'N/A',
            r.start_time || 'N/A',
            r.done_at ? formatSessionTimestamp(r.done_at) : r.done_time || 'N/A',
            r.duration_display || '0 Mins',
            r.marked_by_name || '',
            formatRoleLabel(r.marked_by_role),
            r.is_bulk ? 'Bulk Done' : 'Individual Done'
        ]);
        const csv = [headers.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Student_Chart_Report_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handlePrint = () => {
        const rowsHtml = filteredRecords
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
                        <td><strong>${r.chart_name || ''}</strong><br/><span style="color:#64748b;font-size:11px;">MDL ${r.module} | FCT ${r.facet} | PHS ${r.phase} • Day ${r.day}</span></td>
                        <td>${loginTxt}</td>
                        <td>${logoutTxt}</td>
                        <td>${r.start_time || '—'}</td>
                        <td>${doneTxt}</td>
                        <td><strong>${r.duration_display || '0 Mins'}</strong></td>
                        <td>${r.marked_by_name || '—'} (${formatRoleLabel(r.marked_by_role)})</td>
                    </tr>
                `;
            })
            .join('');

        const win = window.open('', '_blank', 'width=1120,height=760');
        if (!win) return;
        win.document.write(`
            <html>
            <head>
                <title>Student Chart Report</title>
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
                <h1>Student Chart Report</h1>
                <div class="meta">
                    Generated: ${new Date().toLocaleString()} &nbsp;|&nbsp;
                    Total Records: <strong>${filteredRecords.length}</strong> &nbsp;|&nbsp;
                    Students: <strong>${stats.uniqueStudents}</strong> &nbsp;|&nbsp;
                    Average Duration: <strong>${stats.avgDurationDisplay}</strong>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Student Name</th>
                            <th>Chart / Day</th>
                            <th>Login Time</th>
                            <th>Logout Time</th>
                            <th>Start Time</th>
                            <th>Done Time</th>
                            <th>Duration Spent</th>
                            <th>Marked By</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml || '<tr><td colspan="9" style="text-align:center;padding:24px;">No records found.</td></tr>'}</tbody>
                </table>
            </body>
            </html>
        `);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 250);
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 font-sans">
            <Toast ref={toast} />

            <div className="max-w-7xl mx-auto flex flex-col gap-5">
                {/* Header Banner */}
                <div className="bg-gradient-to-r from-[#07193d] via-[#0B2149] to-[#133673] rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-blue-400/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2.5">
                            <i className="pi pi-file-check text-emerald-300"></i>
                            <span>Student Chart Report</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-cyan-100/90 font-medium mt-1">
                            Captured Done completions with student name, login/logout time, program start time, done time, and duration spent.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            onClick={fetchReport}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                        >
                            <i className={isLoading ? 'pi pi-spin pi-spinner text-xs' : 'pi pi-refresh text-xs'}></i>
                            <span>Refresh</span>
                        </button>
                        <button
                            type="button"
                            disabled={filteredRecords.length === 0}
                            onClick={handlePrint}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 border border-cyan-300/50 text-cyan-100 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                        >
                            <i className="pi pi-print text-xs"></i>
                            <span>Print</span>
                        </button>
                        <button
                            type="button"
                            disabled={filteredRecords.length === 0}
                            onClick={handleExportCsv}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer transition-colors"
                        >
                            <i className="pi pi-download text-xs"></i>
                            <span>Export CSV</span>
                        </button>
                    </div>
                </div>

                {/* KPI Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Done Records</div>
                        <div className="text-2xl font-black text-[#0B2149] mt-1">{stats.totalRecords}</div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Students Completed</div>
                        <div className="text-2xl font-black text-emerald-600 mt-1">{stats.uniqueStudents}</div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Charts Tracked</div>
                        <div className="text-2xl font-black text-blue-600 mt-1">{stats.uniqueCharts}</div>
                    </div>
                    <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-amber-700 uppercase tracking-wider">Avg Duration Spent</div>
                        <div className="text-2xl font-black text-amber-600 mt-1">{stats.avgDurationDisplay}</div>
                    </div>
                </div>

                {/* Filter Toolbar */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                        <i className="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search student name, chart name, email, marked by..."
                            className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B2149]"
                        />
                    </div>

                    <select
                        value={selectedChartFilter}
                        onChange={(e) => setSelectedChartFilter(e.target.value)}
                        className="px-3 py-2 text-xs sm:text-sm font-bold text-slate-700 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B2149] cursor-pointer max-w-[260px]"
                    >
                        <option value="all">All Charts ({uniqueCharts.length})</option>
                        {uniqueCharts.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={selectedDayFilter}
                        onChange={(e) => setSelectedDayFilter(e.target.value)}
                        className="px-3 py-2 text-xs sm:text-sm font-bold text-slate-700 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B2149] cursor-pointer"
                    >
                        <option value="all">All Days</option>
                        {uniqueDays.map((d) => (
                            <option key={d} value={d}>
                                Day {d}
                            </option>
                        ))}
                    </select>

                    <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'bulk', label: 'Bulk' },
                            { id: 'single', label: 'Individual' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setModeFilter(tab.id)}
                                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    modeFilter === tab.id
                                        ? 'bg-[#0B2149] text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Report Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    {isLoading ? (
                        <div className="py-16 flex flex-col items-center justify-center text-slate-500">
                            <i className="pi pi-spin pi-spinner text-3xl text-[#0B2149] mb-3"></i>
                            <span className="text-sm font-bold">Loading Student Chart Report...</span>
                        </div>
                    ) : filteredRecords.length === 0 ? (
                        <div className="py-16 px-6 text-center">
                            <i className="pi pi-file-excel text-4xl text-slate-300 mb-3 block"></i>
                            <h3 className="text-base font-black text-slate-700">No Student Chart Done Records Found</h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
                                Click <strong>DONE</strong> in the Reading Plan Student View or mark students Done on the <strong>Chart Students</strong> page to capture records here.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                    <tr className="bg-[#0B2149] text-white text-[11px] uppercase tracking-wider">
                                        <th className="py-3.5 px-3 font-black">#</th>
                                        <th className="py-3.5 px-3 font-black">Student Name</th>
                                        <th className="py-3.5 px-3 font-black">Chart &amp; Day</th>
                                        <th className="py-3.5 px-3 font-black">Login Time</th>
                                        <th className="py-3.5 px-3 font-black">Logout Time</th>
                                        <th className="py-3.5 px-3 font-black">Start Time</th>
                                        <th className="py-3.5 px-3 font-black">Done Time</th>
                                        <th className="py-3.5 px-3 font-black">Duration Spent</th>
                                        <th className="py-3.5 px-3 font-black">Marked By</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredRecords.map((r, idx) => (
                                        <tr key={r.id || `${r.student_id}_${r.day}_${idx}`} className="hover:bg-slate-50">
                                            <td className="py-3.5 px-3 font-bold text-slate-500">{idx + 1}</td>
                                            <td className="py-3.5 px-3">
                                                <div className="font-black text-[#0B2149]">{r.student_name}</div>
                                                <div className="text-[11px] text-slate-500 flex flex-wrap gap-1.5 mt-0.5">
                                                    {r.enrollment_number && (
                                                        <span className="font-semibold text-blue-700">
                                                            {r.enrollment_number}
                                                        </span>
                                                    )}
                                                    {r.student_email && <span>{r.student_email}</span>}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <div className="font-bold text-slate-800">{r.chart_name}</div>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-black text-[10px]">
                                                        Day {r.day}
                                                    </span>
                                                    <span className="text-[11px] text-slate-500 font-semibold">
                                                        MDL {r.module} • FCT {r.facet} • PHS {r.phase}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-slate-700">
                                                {r.login_time ? formatSessionTimestamp(r.login_time) : '—'}
                                            </td>
                                            <td className="py-3.5 px-3 whitespace-nowrap">
                                                {r.logout_time ? (
                                                    <span className="font-semibold text-slate-700">
                                                        {formatSessionTimestamp(r.logout_time)}
                                                    </span>
                                                ) : r.session_status === 'active' ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                        Active (Logged In)
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">—</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-slate-600">
                                                {r.start_time || '—'}
                                            </td>
                                            <td className="py-3.5 px-3 whitespace-nowrap font-bold text-emerald-700">
                                                {r.done_at ? formatSessionTimestamp(r.done_at) : r.done_time || '—'}
                                            </td>
                                            <td className="py-3.5 px-3 whitespace-nowrap">
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-black text-xs">
                                                    {r.duration_display || '0 Mins'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3 text-xs">
                                                <div className="font-bold text-slate-800">{r.marked_by_name || '—'}</div>
                                                <div className="text-[11px] text-slate-500">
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
                </div>
            </div>
        </div>
    );
};

export default StudentChartReport;
