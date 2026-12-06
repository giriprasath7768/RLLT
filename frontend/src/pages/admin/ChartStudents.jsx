import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Toast } from 'primereact/toast';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import ChartDoneReportModal, { formatSessionTimestamp } from '../../components/admin/ChartDoneReportModal';

/**
 * Parse a time string like "09:30 AM", "10:15:20 PM", or "14:30" into seconds since midnight.
 */
const parseTimeOfDaySeconds = (timeStr) => {
    if (!timeStr) return null;
    const s = String(timeStr).trim().toUpperCase();
    const m12 = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/);
    if (m12) {
        let h = parseInt(m12[1], 10);
        const min = parseInt(m12[2], 10);
        const sec = m12[3] ? parseInt(m12[3], 10) : 0;
        const period = m12[4];
        if (period === 'PM' && h !== 12) h += 12;
        if (period === 'AM' && h === 12) h = 0;
        return h * 3600 + min * 60 + sec;
    }
    const m24 = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m24) {
        const h = parseInt(m24[1], 10);
        const min = parseInt(m24[2], 10);
        const sec = m24[3] ? parseInt(m24[3], 10) : 0;
        return h * 3600 + min * 60 + sec;
    }
    return null;
};

const formatDateTo12Hr = (dateObj, includeSeconds = false) => {
    const d = dateObj instanceof Date && !isNaN(dateObj) ? dateObj : new Date();
    const rawH = d.getHours();
    const period = rawH >= 12 ? 'PM' : 'AM';
    const h12 = rawH % 12 === 0 ? 12 : rawH % 12;
    const hh = String(h12).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (includeSeconds) {
        const ss = String(d.getSeconds()).padStart(2, '0');
        return `${hh}:${mm}:${ss} ${period}`;
    }
    return `${hh}:${mm} ${period}`;
};

const computeDurationFromStartToEnd = (startTimeStr, endDateObj) => {
    const endDate = endDateObj instanceof Date && !isNaN(endDateObj) ? endDateObj : new Date();
    const endTimeStr = formatDateTo12Hr(endDate, false);
    const startSec = parseTimeOfDaySeconds(startTimeStr);
    if (startSec === null) {
        return {
            startTime: startTimeStr || 'Not Set',
            endTime: endTimeStr,
            durationMinutes: 0,
            durationDisplay: '0 Mins'
        };
    }

    const endSec = endDate.getHours() * 3600 + endDate.getMinutes() * 60 + endDate.getSeconds();
    let diffSec = endSec - startSec;
    if (diffSec < 0) {
        diffSec += 24 * 3600;
    }

    const totalMins = diffSec / 60;
    const hrs = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;

    let display = '';
    if (hrs > 0 && mins > 0) {
        display = `${hrs} Hr ${mins} Mins`;
    } else if (hrs > 0) {
        display = `${hrs} Hr`;
    } else if (mins > 0) {
        display = `${mins} Mins`;
    } else {
        display = `${secs} Secs`;
    }

    return {
        startTime: startTimeStr,
        endTime: endTimeStr,
        durationMinutes: Math.round(totalMins * 100) / 100,
        durationDisplay: display
    };
};

const formatRoleBadge = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'super_admin') return 'Super Admin';
    if (r === 'admin') return 'Admin';
    if (r === 'leader') return 'Leader';
    if (r === 'ttom_user') return 'TTOM User';
    return 'Student';
};

const ChartStudents = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const toast = useRef(null);

    const host = 'http://' + window.location.hostname + ':8000';
    const navState = location.state || {};

    const [userRole, setUserRole] = useState(null);
    const [chartInfo, setChartInfo] = useState({
        id: navState.readingPlanId || 'default',
        chart_name: navState.chartName || 'Reading Plan Chart',
        module: navState.module || 5,
        facet: navState.facet || 2,
        phase: navState.phase || 1,
        total_days: navState.totalDays || 30,
        start_date: navState.startDate || '',
        start_time: navState.startTime || ''
    });
    const [selectedDay, setSelectedDay] = useState(Number(navState.selectedDay) || 1);
    const [students, setStudents] = useState([]);
    const [completedCountsByDay, setCompletedCountsByDay] = useState({});
    const [selectedStudentIds, setSelectedStudentIds] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'done'
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [nowTime, setNowTime] = useState(() => new Date());

    // Done Report Modal
    const [showDoneReport, setShowDoneReport] = useState(false);
    const [doneReportRecords, setDoneReportRecords] = useState([]);
    const [isDoneReportLoading, setIsDoneReportLoading] = useState(false);

    // Quick Assign Students Modal (for Admin / Super Admin / Leader)
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [allSystemStudents, setAllSystemStudents] = useState([]);
    const [assignSearch, setAssignSearch] = useState('');
    const [assignLocationFilter, setAssignLocationFilter] = useState(null);
    const [assignPickIds, setAssignPickIds] = useState(new Set());
    const [isAssigning, setIsAssigning] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => setNowTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        axios
            .get(`${host}/api/me`, { withCredentials: true })
            .then((res) => setUserRole(res.data.role))
            .catch(() => {});
    }, [host]);

    const chartIdToQuery = navState.readingPlanId || chartInfo.id || 'default';

    const fetchChartStudents = useCallback(async (dayNum) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams();
            params.set('day', String(dayNum || 1));
            if (navState.module) params.set('module', String(navState.module));
            if (navState.facet) params.set('facet', String(navState.facet));
            if (navState.phase) params.set('phase', String(navState.phase));

            const res = await axios.get(
                `${host}/api/charts/reading-plans/${encodeURIComponent(chartIdToQuery)}/students?${params.toString()}`,
                { withCredentials: true }
            );
            const data = res.data || {};
            if (data.chart) {
                setChartInfo((prev) => ({
                    ...prev,
                    ...data.chart,
                    start_time: data.chart.start_time || navState.startTime || prev.start_time || '',
                    start_date: data.chart.start_date || navState.startDate || prev.start_date || ''
                }));
            }
            setStudents(Array.isArray(data.students) ? data.students : []);
            setCompletedCountsByDay(data.completed_counts_by_day || {});
            setSelectedStudentIds(new Set());
        } catch (err) {
            console.error('Failed to load chart students:', err);
            toast.current?.show({
                severity: 'error',
                summary: 'Load Failed',
                detail: err.response?.data?.detail || 'Could not load assigned students for this chart.',
                life: 3500
            });
        } finally {
            setIsLoading(false);
        }
    }, [host, chartIdToQuery, navState.module, navState.facet, navState.phase, navState.startTime, navState.startDate]);

    useEffect(() => {
        fetchChartStudents(selectedDay);
    }, [selectedDay, fetchChartStudents]);

    const liveTiming = useMemo(
        () => computeDurationFromStartToEnd(chartInfo.start_time, nowTime),
        [chartInfo.start_time, nowTime]
    );

    const filteredStudents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return students.filter((s) => {
            if (statusFilter === 'done' && !s.is_done) return false;
            if (statusFilter === 'pending' && s.is_done) return false;
            if (!q) return true;
            return (
                (s.name || '').toLowerCase().includes(q) ||
                (s.email || '').toLowerCase().includes(q) ||
                (s.enrollment_number || '').toLowerCase().includes(q) ||
                (s.group_name || '').toLowerCase().includes(q) ||
                (s.location_name || '').toLowerCase().includes(q)
            );
        });
    }, [students, searchQuery, statusFilter]);

    const doneCount = useMemo(() => students.filter((s) => s.is_done).length, [students]);
    const pendingCount = students.length - doneCount;

    const allFilteredSelected =
        filteredStudents.length > 0 &&
        filteredStudents.every((s) => selectedStudentIds.has(s.student_id));

    const toggleSelectStudent = (studentId) => {
        setSelectedStudentIds((prev) => {
            const next = new Set(prev);
            if (next.has(studentId)) {
                next.delete(studentId);
            } else {
                next.add(studentId);
            }
            return next;
        });
    };

    const toggleSelectAllFiltered = () => {
        if (allFilteredSelected) {
            setSelectedStudentIds((prev) => {
                const next = new Set(prev);
                filteredStudents.forEach((s) => next.delete(s.student_id));
                return next;
            });
        } else {
            setSelectedStudentIds((prev) => {
                const next = new Set(prev);
                filteredStudents.forEach((s) => next.add(s.student_id));
                return next;
            });
        }
    };

    const selectAllPending = () => {
        const pendingIds = filteredStudents.filter((s) => !s.is_done).map((s) => s.student_id);
        setSelectedStudentIds(new Set(pendingIds));
    };

    const handleMarkDone = async (targetIds, isBulk = false) => {
        if (!Array.isArray(targetIds) || targetIds.length === 0) {
            toast.current?.show({
                severity: 'warn',
                summary: 'No Students Selected',
                detail: 'Select at least one student to mark Done.',
                life: 3000
            });
            return;
        }

        setIsSubmitting(true);
        try {
            const completionNow = new Date();
            const timing = computeDurationFromStartToEnd(chartInfo.start_time, completionNow);
            const targetChartId = chartInfo.id || chartIdToQuery;

            const res = await axios.post(
                `${host}/api/charts/reading-plans/${encodeURIComponent(targetChartId)}/students/done`,
                {
                    student_ids: targetIds,
                    day: selectedDay,
                    module: Number(chartInfo.module) || 5,
                    facet: Number(chartInfo.facet) || 2,
                    phase: Number(chartInfo.phase) || 1,
                    chart_name: chartInfo.chart_name,
                    start_time: timing.startTime,
                    end_time: timing.endTime,
                    duration_minutes: timing.durationMinutes,
                    duration_display: timing.durationDisplay,
                    is_bulk: isBulk
                },
                { withCredentials: true }
            );

            toast.current?.show({
                severity: 'success',
                summary: isBulk ? 'Bulk Done Updated' : 'Done Updated',
                detail: `Done status has been updated for ${targetIds.length} student(s).`,
                life: 3000
            });
            await fetchChartStudents(selectedDay);
        } catch (err) {
            console.error('Error marking students done:', err);
            toast.current?.show({
                severity: 'error',
                summary: 'Save Failed',
                detail: err.response?.data?.detail || 'Could not mark Done. Please try again.',
                life: 3500
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const openDoneReportModal = async (cidOverride = null, dayOverride = null) => {
        const targetChartId = cidOverride || chartInfo.id || chartIdToQuery;
        const targetDay = dayOverride || selectedDay;
        setShowDoneReport(true);
        setIsDoneReportLoading(true);
        try {
            const repRes = await axios.get(
                `${host}/api/charts/reading-plans/${encodeURIComponent(targetChartId)}/done-report?day=${targetDay}`,
                { withCredentials: true }
            );
            setDoneReportRecords(Array.isArray(repRes.data?.records) ? repRes.data.records : []);
        } catch (err) {
            console.error('Failed to load done report:', err);
            setDoneReportRecords([]);
        } finally {
            setIsDoneReportLoading(false);
        }
    };

    const handleUndoDone = async (student) => {
        setIsSubmitting(true);
        try {
            const targetChartId = chartInfo.id || chartIdToQuery;
            await axios.delete(
                `${host}/api/charts/reading-plans/${encodeURIComponent(targetChartId)}/students/done/${student.student_id}?day=${selectedDay}`,
                { withCredentials: true }
            );
            toast.current?.show({
                severity: 'info',
                summary: 'Unmarked',
                detail: `Removed Day ${selectedDay} Done for ${student.name}.`,
                life: 2500
            });
            await fetchChartStudents(selectedDay);
        } catch (err) {
            console.error('Undo done error:', err);
            toast.current?.show({
                severity: 'error',
                summary: 'Undo Failed',
                detail: err.response?.data?.detail || 'Could not undo completion.',
                life: 3000
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleOpenAssignModal = async () => {
        setShowAssignModal(true);
        setAssignSearch('');
        setAssignLocationFilter(null);
        setAssignPickIds(new Set());
        try {
            const res = await axios.get(`${host}/api/students?t=${Date.now()}`, { withCredentials: true });
            const list = Array.isArray(res.data) ? res.data : [];
            const alreadyAssigned = new Set(students.map((s) => s.student_id));
            setAllSystemStudents(list.filter((s) => !alreadyAssigned.has(String(s.id))));
        } catch (err) {
            console.error('Failed to load system students:', err);
            setAllSystemStudents([]);
        }
    };

    const handleConfirmAssign = async () => {
        if (assignPickIds.size === 0) {
            toast.current?.show({
                severity: 'warn',
                summary: 'Select Students',
                detail: 'Choose at least one student to assign to this chart.',
                life: 2500
            });
            return;
        }

        setIsAssigning(true);
        try {
            const start = new Date();
            const end = new Date(start);
            end.setDate(end.getDate() + Math.max(1, (Number(chartInfo.total_days) || 30) - 1));

            await axios.post(
                `${host}/api/assignments/bulk`,
                {
                    user_ids: [...assignPickIds],
                    chart_id: chartInfo.id || chartIdToQuery,
                    chart_type: 'Reading Plan Chart',
                    start_date: start.toISOString(),
                    end_date: end.toISOString()
                },
                { withCredentials: true }
            );

            toast.current?.show({
                severity: 'success',
                summary: 'Assigned',
                detail: `Assigned ${assignPickIds.size} student(s) to ${chartInfo.chart_name}.`,
                life: 3000
            });
            setShowAssignModal(false);
            await fetchChartStudents(selectedDay);
        } catch (err) {
            console.error('Error assigning students:', err);
            toast.current?.show({
                severity: 'error',
                summary: 'Assignment Failed',
                detail: err.response?.data?.detail || 'Could not assign students to this chart.',
                life: 3500
            });
        } finally {
            setIsAssigning(false);
        }
    };

    const baseRoute = userRole === 'student' ? '/dashboard/student' : '/admin';
    const totalDays = Number(chartInfo.total_days) || 30;
    const canManageAssignments = userRole && userRole !== 'student';

    const getStudentLocationText = (s) => {
        const parts = [s?.location_name, s?.country].filter((p) => p && String(p).trim());
        return parts.join(', ');
    };

    const assignLocationOptions = useMemo(() => {
        const map = new Map();
        allSystemStudents.forEach((s) => {
            const locText = getStudentLocationText(s);
            if (locText && !map.has(locText)) {
                map.set(locText, { label: locText, value: locText });
            }
        });
        return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
    }, [allSystemStudents]);

    const filteredAssignableStudents = useMemo(() => {
        const q = assignSearch.trim().toLowerCase();
        return allSystemStudents.filter((s) => {
            const locText = getStudentLocationText(s);
            if (assignLocationFilter && locText !== assignLocationFilter) {
                return false;
            }
            if (!q) return true;
            return (
                (s.name || '').toLowerCase().includes(q) ||
                (s.location_name || '').toLowerCase().includes(q) ||
                (s.country || '').toLowerCase().includes(q) ||
                locText.toLowerCase().includes(q) ||
                (s.email || '').toLowerCase().includes(q) ||
                (s.enrollment_number || '').toLowerCase().includes(q)
            );
        });
    }, [allSystemStudents, assignSearch, assignLocationFilter]);

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 font-sans">
            <Toast ref={toast} />

            <div className="max-w-7xl mx-auto flex flex-col gap-5">
                {/* Top Navigation & Header Card */}
                <div className="bg-gradient-to-r from-[#07193d] via-[#0B2149] to-[#133673] rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-blue-400/30">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(`${baseRoute}/reading-plan/student-view`, {
                                        state: {
                                            readingPlanId: chartInfo.id !== 'default' ? chartInfo.id : navState.readingPlanId,
                                            preselect: {
                                                module: chartInfo.module,
                                                facet: chartInfo.facet,
                                                phase: chartInfo.phase
                                            }
                                        }
                                    })
                                }
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 border border-cyan-300/40 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                            >
                                <i className="pi pi-arrow-left text-xs"></i>
                                <span>Back to Student View</span>
                            </button>
                            <span className="px-3 py-1 rounded-full bg-cyan-400/20 border border-cyan-300/50 text-cyan-200 text-xs font-black tracking-wider uppercase">
                                MDL {chartInfo.module} | FCT {chartInfo.facet} | PHS {chartInfo.phase}
                            </span>
                        </div>

                        {/* Day Switcher */}
                        <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-2.5 py-1.5">
                            <button
                                type="button"
                                onClick={() => setSelectedDay((prev) => (prev <= 1 ? totalDays : prev - 1))}
                                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                                title="Previous Day"
                            >
                                <i className="pi pi-chevron-left text-xs"></i>
                            </button>
                            <select
                                value={selectedDay}
                                onChange={(e) => setSelectedDay(Number(e.target.value))}
                                className="bg-transparent text-white font-black text-sm px-2 focus:outline-none cursor-pointer"
                            >
                                {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => {
                                    const cnt = completedCountsByDay[String(d)] || 0;
                                    return (
                                        <option key={d} value={d} className="text-slate-900">
                                            Day {d}{cnt > 0 ? ` (${cnt} Done)` : ''}
                                        </option>
                                    );
                                })}
                            </select>
                            <button
                                type="button"
                                onClick={() => setSelectedDay((prev) => (prev >= totalDays ? 1 : prev + 1))}
                                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                                title="Next Day"
                            >
                                <i className="pi pi-chevron-right text-xs"></i>
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
                                <i className="pi pi-users text-cyan-300"></i>
                                <span>Chart Students</span>
                            </h1>
                            <p className="text-sm sm:text-base text-cyan-100/90 font-semibold mt-1">
                                {chartInfo.chart_name} • {totalDays} Days
                                {chartInfo.start_date ? ` • Start Date: ${chartInfo.start_date}` : ''}
                            </p>
                        </div>

                        {/* Live Program Timing & Duration Strip */}
                        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                            <div className="rounded-xl bg-white/10 border border-white/20 px-3.5 py-2">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                                    Program Start Time
                                </div>
                                <div className="text-sm sm:text-base font-black text-white mt-0.5">
                                    {chartInfo.start_time || 'Not Set'}
                                </div>
                            </div>
                            <div className="rounded-xl bg-white/10 border border-white/20 px-3.5 py-2">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                                    End Time (On Done)
                                </div>
                                <div className="text-sm sm:text-base font-black text-emerald-300 mt-0.5">
                                    {formatDateTo12Hr(nowTime, true)}
                                </div>
                            </div>
                            <div className="rounded-xl bg-amber-400/20 border border-amber-300/50 px-3.5 py-2">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                                    Calculated Duration
                                </div>
                                <div className="text-sm sm:text-base font-black text-amber-300 mt-0.5">
                                    {liveTiming.durationDisplay}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Summary Stat Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Assigned Students</div>
                        <div className="text-2xl font-black text-[#0B2149] mt-1">{students.length}</div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Selected</div>
                        <div className="text-2xl font-black text-blue-600 mt-1">{selectedStudentIds.size}</div>
                    </div>
                    <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Day {selectedDay} Done</div>
                        <div className="text-2xl font-black text-emerald-600 mt-1">{doneCount}</div>
                    </div>
                    <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs">
                        <div className="text-xs font-bold text-amber-700 uppercase tracking-wider">Day {selectedDay} Pending</div>
                        <div className="text-2xl font-black text-amber-600 mt-1">{pendingCount}</div>
                    </div>
                </div>

                {/* Toolbar: Search, Filter, Bulk Done & Assign Students */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                        <div className="relative flex-1 max-w-sm">
                            <i className="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search student name, email, group..."
                                className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B2149]"
                            />
                        </div>

                        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                            {[
                                { id: 'all', label: `All (${students.length})` },
                                { id: 'pending', label: `Pending (${pendingCount})` },
                                { id: 'done', label: `Done (${doneCount})` }
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === tab.id
                                            ? 'bg-[#0B2149] text-white shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {pendingCount > 0 && (
                            <button
                                type="button"
                                onClick={selectAllPending}
                                className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                            >
                                Select Pending ({pendingCount})
                            </button>
                        )}

                        {canManageAssignments && (
                            <button
                                type="button"
                                onClick={handleOpenAssignModal}
                                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2149] hover:bg-[#132f63] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
                            >
                                <i className="pi pi-user-plus text-xs"></i>
                                <span>Assign Students</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => openDoneReportModal()}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
                        >
                            <i className="pi pi-file-check text-xs"></i>
                            <span>Done Report</span>
                        </button>

                        <button
                            type="button"
                            disabled={isSubmitting || selectedStudentIds.size === 0}
                            onClick={() => handleMarkDone([...selectedStudentIds], true)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer transition-all"
                        >
                            <i className={isSubmitting ? 'pi pi-spin pi-spinner text-xs' : 'pi pi-check-circle text-sm'}></i>
                            <span>Bulk Done ({selectedStudentIds.size})</span>
                        </button>
                    </div>
                </div>

                {/* Assigned Students Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    {isLoading ? (
                        <div className="py-16 flex flex-col items-center justify-center text-slate-500">
                            <i className="pi pi-spin pi-spinner text-3xl text-[#0B2149] mb-3"></i>
                            <span className="text-sm font-bold">Loading assigned students...</span>
                        </div>
                    ) : filteredStudents.length === 0 ? (
                        <div className="py-16 px-6 text-center">
                            <i className="pi pi-users text-4xl text-slate-300 mb-3 block"></i>
                            <h3 className="text-base font-black text-slate-700">
                                {students.length === 0
                                    ? 'No Students Assigned to This Chart Yet'
                                    : 'No Matching Students Found'}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
                                {students.length === 0
                                    ? 'Assign students to this chart from Manage Students or click "Assign Students" above to list them here.'
                                    : 'Try adjusting your search query or status filter.'}
                            </p>
                            {students.length === 0 && canManageAssignments && (
                                <button
                                    type="button"
                                    onClick={handleOpenAssignModal}
                                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B2149] hover:bg-[#132f63] text-white text-sm font-bold cursor-pointer shadow-sm"
                                >
                                    <i className="pi pi-user-plus text-xs"></i>
                                    <span>Assign Students to This Chart</span>
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#0B2149] text-white text-xs uppercase tracking-wider">
                                        <th className="py-3.5 px-4 w-12">
                                            <input
                                                type="checkbox"
                                                checked={allFilteredSelected}
                                                onChange={toggleSelectAllFiltered}
                                                className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                                                title="Select / Deselect All"
                                            />
                                        </th>
                                        <th className="py-3.5 px-3 font-black">#</th>
                                        <th className="py-3.5 px-3 font-black">Student Name</th>
                                        <th className="py-3.5 px-3 font-black">Login / Logout</th>
                                        <th className="py-3.5 px-3 font-black">Day {selectedDay} Status</th>
                                        <th className="py-3.5 px-3 font-black">Start Time</th>
                                        <th className="py-3.5 px-3 font-black">Done Time</th>
                                        <th className="py-3.5 px-3 font-black">Duration</th>
                                        <th className="py-3.5 px-3 font-black">Done By</th>
                                        <th className="py-3.5 px-4 font-black text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredStudents.map((stu, idx) => {
                                        const isChecked = selectedStudentIds.has(stu.student_id);
                                        return (
                                            <tr
                                                key={stu.student_id}
                                                className={`transition-colors ${
                                                    stu.is_done
                                                        ? 'bg-emerald-50/50 hover:bg-emerald-50'
                                                        : isChecked
                                                        ? 'bg-blue-50/70 hover:bg-blue-50'
                                                        : 'hover:bg-slate-50'
                                                }`}
                                            >
                                                <td className="py-3.5 px-4">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => toggleSelectStudent(stu.student_id)}
                                                        className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                                                    />
                                                </td>
                                                <td className="py-3.5 px-3 font-bold text-slate-500">{idx + 1}</td>
                                                <td className="py-3.5 px-3">
                                                    <div className="font-black text-[#0B2149]">{stu.name}</div>
                                                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                                                        {stu.enrollment_number && (
                                                            <span className="font-semibold text-blue-700">
                                                                {stu.enrollment_number}
                                                            </span>
                                                        )}
                                                        {stu.email && <span>{stu.email}</span>}
                                                        {!stu.email && stu.mobile_number && <span>{stu.mobile_number}</span>}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                                                    <div>
                                                        <span className="font-bold text-slate-700">In: </span>
                                                        {stu.login_time ? formatSessionTimestamp(stu.login_time) : '—'}
                                                    </div>
                                                    <div className="mt-0.5">
                                                        <span className="font-bold text-slate-700">Out: </span>
                                                        {stu.logout_time ? (
                                                            formatSessionTimestamp(stu.logout_time)
                                                        ) : stu.session_status === 'active' ? (
                                                            <span className="text-emerald-700 font-bold">Active</span>
                                                        ) : (
                                                            '—'
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-3">
                                                    {stu.is_done ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-black">
                                                            <i className="pi pi-check-circle text-xs"></i>
                                                            DONE
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-black">
                                                            <i className="pi pi-clock text-xs"></i>
                                                            PENDING
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-3 font-bold text-slate-700 whitespace-nowrap">
                                                    {stu.start_time || chartInfo.start_time || '—'}
                                                </td>
                                                <td className="py-3.5 px-3 font-bold text-emerald-700 whitespace-nowrap">
                                                    {stu.is_done ? stu.end_time || '—' : '—'}
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap">
                                                    {stu.is_done ? (
                                                        <span className="px-2.5 py-1 rounded-lg bg-[#0B2149]/10 text-[#0B2149] font-black text-xs">
                                                            {stu.duration_display || '0 Mins'}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-slate-400">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-3 text-xs">
                                                    {stu.is_done ? (
                                                        <div>
                                                            <div className="font-bold text-slate-800">
                                                                {stu.marked_by_name || 'User'}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500">
                                                                {formatRoleBadge(stu.marked_by_role)}
                                                                {stu.is_bulk ? ' • Bulk' : ''}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    {stu.is_done ? (
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                disabled={isSubmitting}
                                                                onClick={() => handleMarkDone([stu.student_id], false)}
                                                                title="Update Done time & duration"
                                                                className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold cursor-pointer"
                                                            >
                                                                Update
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={isSubmitting}
                                                                onClick={() => handleUndoDone(stu)}
                                                                className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                                                            >
                                                                Undo
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={isSubmitting}
                                                            onClick={() => handleMarkDone([stu.student_id], false)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer transition-colors"
                                                        >
                                                            <i className="pi pi-check text-[11px]"></i>
                                                            <span>Mark Done</span>
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Done Completion Report Modal */}
            <ChartDoneReportModal
                visible={showDoneReport}
                onHide={() => setShowDoneReport(false)}
                chartName={chartInfo.chart_name}
                moduleVal={chartInfo.module}
                facetVal={chartInfo.facet}
                phaseVal={chartInfo.phase}
                dayNum={selectedDay}
                startTime={chartInfo.start_time}
                records={doneReportRecords}
                isLoading={isDoneReportLoading}
                onOpenFullReport={() => {
                    setShowDoneReport(false);
                    navigate(
                        userRole === 'student'
                            ? '/dashboard/student/student-chart-report'
                            : '/admin/reports/student-chart-report'
                    );
                }}
            />

            {/* Quick Assign Students Modal — Matching Application Standard Popup Design (bg-[#060238] frame + white card) */}
            <Dialog
                visible={showAssignModal}
                breakpoints={{ '960px': '75vw', '641px': '95vw' }}
                modal
                className="p-fluid custom-admin-dialog max-w-3xl w-full"
                onHide={() => setShowAssignModal(false)}
                showHeader={false}
                contentClassName="rounded-3xl overflow-hidden bg-[#060238] p-0"
            >
                <div className="p-4 sm:p-6">
                    <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-gray-200 p-6 sm:p-8">
                        <div className="flex justify-between items-center mb-5 border-b border-gray-100 pb-4">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800 m-0">Assign Students</h2>
                                <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-0">
                                    {chartInfo.chart_name} • MDL {chartInfo.module} | FCT {chartInfo.facet} | PHS {chartInfo.phase}
                                </p>
                            </div>
                            <Button
                                icon="pi pi-times"
                                rounded
                                text
                                severity="secondary"
                                aria-label="Cancel"
                                onClick={() => setShowAssignModal(false)}
                                className="w-8 h-8 p-0"
                            />
                        </div>

                        <div className="formgrid grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="field">
                                <label htmlFor="assignStudentSearch" className="font-semibold block mb-1 text-sm text-gray-700">
                                    Search by Student Name / Location
                                </label>
                                <InputText
                                    id="assignStudentSearch"
                                    value={assignSearch}
                                    onChange={(e) => setAssignSearch(e.target.value)}
                                    placeholder="Type student name or location..."
                                    className="w-full"
                                    autoFocus
                                />
                            </div>
                            <div className="field">
                                <label htmlFor="assignLocationSelect" className="font-semibold block mb-1 text-sm text-gray-700">
                                    Filter by Location
                                </label>
                                <Dropdown
                                    id="assignLocationSelect"
                                    value={assignLocationFilter}
                                    options={assignLocationOptions}
                                    onChange={(e) => setAssignLocationFilter(e.value || null)}
                                    placeholder="All Locations"
                                    filter
                                    filterPlaceholder="Search location..."
                                    showClear
                                    className="w-full"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-gray-600">
                                Showing {filteredAssignableStudents.length} student(s)
                            </span>
                            {filteredAssignableStudents.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const allPicked = filteredAssignableStudents.every((s) =>
                                            assignPickIds.has(String(s.id))
                                        );
                                        if (allPicked) {
                                            setAssignPickIds((prev) => {
                                                const next = new Set(prev);
                                                filteredAssignableStudents.forEach((s) => next.delete(String(s.id)));
                                                return next;
                                            });
                                        } else {
                                            setAssignPickIds((prev) => {
                                                const next = new Set(prev);
                                                filteredAssignableStudents.forEach((s) => next.add(String(s.id)));
                                                return next;
                                            });
                                        }
                                    }}
                                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer bg-transparent border-0 p-0"
                                >
                                    {filteredAssignableStudents.every((s) => assignPickIds.has(String(s.id)))
                                        ? 'Deselect All'
                                        : `Select All (${filteredAssignableStudents.length})`}
                                </button>
                            )}
                        </div>

                        <div className="max-h-72 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100 bg-gray-50/40">
                            {filteredAssignableStudents.length === 0 ? (
                                <div className="p-6 text-center text-sm text-gray-500">
                                    All available students are already assigned to this chart or none match your search.
                                </div>
                            ) : (
                                filteredAssignableStudents.map((s) => {
                                    const sid = String(s.id);
                                    const picked = assignPickIds.has(sid);
                                    const locText = getStudentLocationText(s);
                                    return (
                                        <label
                                            key={sid}
                                            className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors ${
                                                picked ? 'bg-blue-50/90' : 'bg-white hover:bg-gray-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                <input
                                                    type="checkbox"
                                                    checked={picked}
                                                    onChange={() => {
                                                        setAssignPickIds((prev) => {
                                                            const next = new Set(prev);
                                                            if (next.has(sid)) next.delete(sid);
                                                            else next.add(sid);
                                                            return next;
                                                        });
                                                    }}
                                                    className="w-4 h-4 accent-blue-600 cursor-pointer shrink-0"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-sm font-semibold text-gray-800 truncate">
                                                        {s.name || s.email}
                                                    </div>
                                                    <div className="text-xs text-gray-500 truncate">
                                                        {s.email}
                                                        {s.enrollment_number ? ` • ${s.enrollment_number}` : ''}
                                                    </div>
                                                </div>
                                            </div>
                                            {locText && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold shrink-0">
                                                    <i className="pi pi-map-marker text-[10px]"></i>
                                                    <span>{locText}</span>
                                                </span>
                                            )}
                                        </label>
                                    );
                                })
                            )}
                        </div>

                        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
                            <Button
                                label="Cancel"
                                onClick={() => setShowAssignModal(false)}
                                className="bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 w-auto px-6 h-10 shadow-sm transition-colors"
                            />
                            <Button
                                label={isAssigning ? 'Assigning...' : `Assign Selected (${assignPickIds.size})`}
                                icon={isAssigning ? 'pi pi-spin pi-spinner' : 'pi pi-check'}
                                disabled={isAssigning || assignPickIds.size === 0}
                                onClick={handleConfirmAssign}
                                className="bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 w-auto px-6 h-10 shadow-sm transition-colors"
                            />
                        </div>
                    </div>
                </div>
            </Dialog>
        </div>
    );
};

export default ChartStudents;
