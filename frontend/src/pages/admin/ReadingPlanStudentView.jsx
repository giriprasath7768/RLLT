import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Toast } from 'primereact/toast';
import seminarLakeBg from '../../assets/seminar-lake-bg.jpg';
import handshakeIcon from '../../assets/handshake-icon.png';
import ChartDoneReportModal from '../../components/admin/ChartDoneReportModal';

// Exact 7 ISI Transformation Color Codes (matching ISI.jsx TRANSFORMATION_COLORS order & hex values)
const TRANSFORMATION_ORBS = [
    {
        color: '#00b4ff',
        glow: '0 0 16px #00b4ff',
        label: 'Sky Blue (#00B4FF)',
        darkRing: '#005b9e',
        midNeon: '#00b4ff',
        brightRim: '#7cd8ff',
        paleEdge: '#c7efff',
        glowRgb: '0, 180, 255',
        outerRgb: '0, 140, 220',
        textColor: '#091b7a',
        pillTextColor: '#000000',
        lightBg: '#f0f9ff',
        softBg: '#bae6fd'
    },
    {
        color: '#00a651',
        glow: '0 0 16px #00a651',
        label: 'Green (#00A651)',
        darkRing: '#006630',
        midNeon: '#00a651',
        brightRim: '#66d99a',
        paleEdge: '#c4f5d9',
        glowRgb: '0, 166, 81',
        outerRgb: '0, 135, 65',
        textColor: '#064e3b',
        pillTextColor: '#ffffff',
        lightBg: '#ecfdf5',
        softBg: '#bbf7d0'
    },
    {
        color: '#3340cd',
        glow: '0 0 16px #3340cd',
        label: 'Indigo Blue (#3340CD)',
        darkRing: '#1b2280',
        midNeon: '#3340cd',
        brightRim: '#8d96f0',
        paleEdge: '#d4d8ff',
        glowRgb: '51, 64, 205',
        outerRgb: '40, 52, 180',
        textColor: '#1e1b6b',
        pillTextColor: '#ffffff',
        lightBg: '#eef2ff',
        softBg: '#c7d2fe'
    },
    {
        color: '#fafa33',
        glow: '0 0 16px #fafa33',
        label: 'Yellow (#FAFA33)',
        darkRing: '#a3a300',
        midNeon: '#fafa33',
        brightRim: '#fdfd8a',
        paleEdge: '#ffffcc',
        glowRgb: '250, 250, 51',
        outerRgb: '215, 200, 0',
        textColor: '#5c4d00',
        pillTextColor: '#000000',
        lightBg: '#fefce8',
        softBg: '#fef08a'
    },
    {
        color: '#bb43b1',
        glow: '0 0 16px #bb43b1',
        label: 'Purple (#BB43B1)',
        darkRing: '#731e6c',
        midNeon: '#bb43b1',
        brightRim: '#e08cd9',
        paleEdge: '#f7d4f4',
        glowRgb: '187, 67, 177',
        outerRgb: '155, 45, 148',
        textColor: '#581c57',
        pillTextColor: '#ffffff',
        lightBg: '#fdf4ff',
        softBg: '#f0ccf0'
    },
    {
        color: '#fe6d01',
        glow: '0 0 16px #fe6d01',
        label: 'Orange (#FE6D01)',
        darkRing: '#a84200',
        midNeon: '#fe6d01',
        brightRim: '#ffb066',
        paleEdge: '#ffe0c2',
        glowRgb: '254, 109, 1',
        outerRgb: '225, 90, 0',
        textColor: '#7c2d12',
        pillTextColor: '#000000',
        lightBg: '#fff7ed',
        softBg: '#fed7aa'
    },
    {
        color: '#fe0005',
        glow: '0 0 16px #fe0005',
        label: 'Red (#FE0005)',
        darkRing: '#9e0003',
        midNeon: '#fe0005',
        brightRim: '#ff7a7d',
        paleEdge: '#ffd0d1',
        glowRgb: '254, 0, 5',
        outerRgb: '215, 0, 4',
        textColor: '#7f1d1d',
        pillTextColor: '#ffffff',
        lightBg: '#fff1f2',
        softBg: '#fecdd3'
    }
];

const MONTH_NAMES = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
];

const SHORT_MONTH_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const WEEKDAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const FULL_WEEKDAY_NAMES = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const SHORT_WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TITLE_MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const BIBLE_BOOKS_CANONICAL = [
    { name: 'Genesis', aliases: ['GEN', 'GENESIS'] },
    { name: 'Exodus', aliases: ['EXO', 'EXOD', 'EXODUS'] },
    { name: 'Leviticus', aliases: ['LEV', 'LEVITICUS'] },
    { name: 'Numbers', aliases: ['NUM', 'NUMBERS'] },
    { name: 'Deuteronomy', aliases: ['DEU', 'DEUT', 'DEUTERONOMY'] },
    { name: 'Joshua', aliases: ['JOS', 'JOSH', 'JOSHUA'] },
    { name: 'Judges', aliases: ['JDG', 'JUDG', 'JUDGES'] },
    { name: 'Ruth', aliases: ['RUT', 'RUTH'] },
    { name: '1 Samuel', aliases: ['1SA', '1SAM', '1 SAMUEL', '1SAMUEL'] },
    { name: '2 Samuel', aliases: ['2SA', '2SAM', '2 SAMUEL', '2SAMUEL'] },
    { name: '1 Kings', aliases: ['1KI', '1KGS', '1 KINGS', '1KINGS'] },
    { name: '2 Kings', aliases: ['2KI', '2KGS', '2 KINGS', '2KINGS'] },
    { name: '1 Chronicles', aliases: ['1CH', '1CHR', '1 CHRONICLES', '1CHRONICLES'] },
    { name: '2 Chronicles', aliases: ['2CH', '2CHR', '2 CHRONICLES', '2CHRONICLES'] },
    { name: 'Ezra', aliases: ['EZR', 'EZRA'] },
    { name: 'Nehemiah', aliases: ['NEH', 'NEHEMIAH'] },
    { name: 'Esther', aliases: ['EST', 'ESTH', 'ESTHER'] },
    { name: 'Job', aliases: ['JOB'] },
    { name: 'Psalms', aliases: ['PSA', 'PS', 'PSALM', 'PSALMS', 'DPSA', 'PSA119'] },
    { name: 'Proverbs', aliases: ['PRO', 'PROV', 'PROVERBS'] },
    { name: 'Ecclesiastes', aliases: ['ECC', 'ECCL', 'ECCLESIASTES'] },
    { name: 'Song of Solomon', aliases: ['SNG', 'SON', 'SOS', 'SONG', 'SONG OF SOLOMON', 'SONG OF SONGS'] },
    { name: 'Isaiah', aliases: ['ISA', 'ISAIAH'] },
    { name: 'Jeremiah', aliases: ['JER', 'JEREMIAH'] },
    { name: 'Lamentations', aliases: ['LAM', 'LAMENTATIONS'] },
    { name: 'Ezekiel', aliases: ['EZK', 'EZE', 'EZEK', 'EZEKIEL'] },
    { name: 'Daniel', aliases: ['DAN', 'DANIEL'] },
    { name: 'Hosea', aliases: ['HOS', 'HOSEA'] },
    { name: 'Joel', aliases: ['JOL', 'JOE', 'JOEL'] },
    { name: 'Amos', aliases: ['AMO', 'AMOS'] },
    { name: 'Obadiah', aliases: ['OBA', 'OBAD', 'OBADIAH'] },
    { name: 'Jonah', aliases: ['JON', 'JONAH'] },
    { name: 'Micah', aliases: ['MIC', 'MICAH'] },
    { name: 'Nahum', aliases: ['NAM', 'NAH', 'NAHUM'] },
    { name: 'Habakkuk', aliases: ['HAB', 'HABAKKUK'] },
    { name: 'Zephaniah', aliases: ['ZEP', 'ZEPH', 'ZEPHANIAH'] },
    { name: 'Haggai', aliases: ['HAG', 'HAGGAI'] },
    { name: 'Zechariah', aliases: ['ZEC', 'ZECH', 'ZECHARIAH'] },
    { name: 'Malachi', aliases: ['MAL', 'MALACHI'] },
    { name: 'Matthew', aliases: ['MAT', 'MATT', 'MATTHEW'] },
    { name: 'Mark', aliases: ['MRK', 'MAR', 'MARK'] },
    { name: 'Luke', aliases: ['LUK', 'LUKE'] },
    { name: 'John', aliases: ['JHN', 'JOH', 'JOHN'] },
    { name: 'Acts', aliases: ['ACT', 'ACTS'] },
    { name: 'Romans', aliases: ['ROM', 'ROMANS'] },
    { name: '1 Corinthians', aliases: ['1CO', '1COR', '1 CORINTHIANS', '1CORINTHIANS'] },
    { name: '2 Corinthians', aliases: ['2CO', '2COR', '2 CORINTHIANS', '2CORINTHIANS'] },
    { name: 'Galatians', aliases: ['GAL', 'GALATIANS'] },
    { name: 'Ephesians', aliases: ['EPH', 'EPHESIANS'] },
    { name: 'Philippians', aliases: ['PHP', 'PHI', 'PHIL', 'PHILIPPIANS'] },
    { name: 'Colossians', aliases: ['COL', 'COLOSSIANS'] },
    { name: '1 Thessalonians', aliases: ['1TH', '1THE', '1THESS', '1 THESSALONIANS'] },
    { name: '2 Thessalonians', aliases: ['2TH', '2THE', '2THESS', '2 THESSALONIANS'] },
    { name: '1 Timothy', aliases: ['1TI', '1TIM', '1 TIMOTHY'] },
    { name: '2 Timothy', aliases: ['2TI', '2TIM', '2 TIMOTHY'] },
    { name: 'Titus', aliases: ['TIT', 'TITUS'] },
    { name: 'Philemon', aliases: ['PHM', 'PHLM', 'PHILEMON'] },
    { name: 'Hebrews', aliases: ['HEB', 'HEBREWS'] },
    { name: 'James', aliases: ['JAS', 'JAM', 'JAMES'] },
    { name: '1 Peter', aliases: ['1PE', '1PET', '1 PETER'] },
    { name: '2 Peter', aliases: ['2PE', '2PET', '2 PETER'] },
    { name: '1 John', aliases: ['1JN', '1JOH', '1 JOHN'] },
    { name: '2 John', aliases: ['2JN', '2JOH', '2 JOHN'] },
    { name: '3 John', aliases: ['3JN', '3JOH', '3 JOHN'] },
    { name: 'Jude', aliases: ['JUD', 'JDE', 'JUDE'] },
    { name: 'Revelation', aliases: ['REV', 'REVELATION'] }
];

const resolveBookCanonicalInfo = (rawEntry) => {
    if (!rawEntry) return null;
    const cleaned = String(rawEntry).trim();
    // Strip trailing chapter numbers / ranges (e.g., "1SAM 1-5" -> "1SAM", "GEN 1" -> "GEN")
    const withoutChaps = cleaned.replace(/\s+\d+(?:\s*[-–:]\s*\d+)*\s*$/, '').trim();
    const upper = withoutChaps.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ');
    const compact = upper.replace(/\s+/g, '');

    for (let i = 0; i < BIBLE_BOOKS_CANONICAL.length; i++) {
        const b = BIBLE_BOOKS_CANONICAL[i];
        if (b.aliases.includes(upper) || b.aliases.includes(compact)) {
            return { order: i, name: b.name };
        }
    }
    return { order: 999, name: withoutChaps || cleaned };
};

const parseStartDate = (dateStr) => {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!dateStr) return todayMidnight;
    const cleaned = String(dateStr).trim().split('T')[0].split(' ')[0].replace(/\//g, '-');
    const parts = cleaned.split('-');
    if (parts.length === 3) {
        if (parts[0].length === 4) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const d = parseInt(parts[2], 10);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y) && y > 1900) {
                return new Date(y, m, d);
            }
        } else {
            const d = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const y = parseInt(parts[2], 10);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y) && y > 1900) {
                return new Date(y, m, d);
            }
        }
    }
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return todayMidnight;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const extractPlanFromApiData = (apiData) => {
    if (!apiData) return null;
    let parsed = {};
    try {
        parsed =
            typeof apiData.state_payload === 'string'
                ? JSON.parse(apiData.state_payload)
                : apiData.state_payload || {};
    } catch (e) {
        parsed = {};
    }

    const fullPlan = parsed.fullPlan || {};
    const mod = Number(apiData.module || fullPlan.mdl || parsed.mdl) || 5;
    const rawFct = Number(apiData.facet || fullPlan.fct || parsed.fct) || 2;
    const fct = mod === 5 && rawFct < 2 ? 2 : rawFct;
    const phs = Number(apiData.phase || fullPlan.phs || parsed.phs) || 1;
    const maxPhases = Number(parsed.maxPhases || fullPlan.maxPhases) || 153;

    const rawChunks = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.payload)
        ? parsed.payload
        : Array.isArray(fullPlan.chunks)
        ? fullPlan.chunks
        : Array.isArray(apiData.chunks)
        ? apiData.chunks
        : [];

    let runningDaySeq = 0;
    const chunks = rawChunks.map((ch, cIdx) => {
        const weekNumber = ch.weekNumber || cIdx + 1;
        const days = (ch.days || []).map((d) => {
            runningDaySeq += 1;
            const seqIdx = runningDaySeq;
            return {
                ...d,
                dayIndex: d.dayIndex ?? d.id ?? seqIdx,
                isoDate: d.isoDate || null,
                weekdayIndex: d.weekdayIndex ?? null,
                m1b: d.m1b || '',
                m1t: d.m1t || '',
                m2b: d.m2b || '',
                m2t: d.m2t || '',
                m3b_morning: d.m3b_morning ?? d.m3b ?? '',
                m3t_morning: d.m3t_morning ?? d.m3t ?? '',
                m3b_evening: d.m3b_evening ?? '',
                m3t_evening: d.m3t_evening ?? '',
                m3b_slot3: d.m3b_slot3 ?? '',
                m3t_slot3: d.m3t_slot3 ?? '',
                mainSlots: Array.isArray(d.mainSlots) ? d.mainSlots : undefined,
                chap: Number(d.chap) || 0,
                verse: Number(d.verse) || 0,
                art: d.art || '30m',
                artMins: Number(d.artMins) || 0
            };
        });
        return {
            ...ch,
            id: ch.id || `week_${weekNumber}`,
            weekNumber,
            teamLabel: ch.teamLabel || `${ch.teamPrefix || 'TEAM / WEEK - '}${weekNumber}`,
            promiseInput: ch.promiseInput || "I WILL MAKE YOU A GREAT NATION: GEN 12:2",
            days
        };
    });

    const allDays = chunks.flatMap((c) =>
        (c.days || []).map((d) => ({
            ...d,
            weekNumber: c.weekNumber,
            teamLabel: c.teamLabel,
            promiseInput: c.promiseInput
        }))
    );

    const parseArtStringToMins = (artStr) => {
        if (!artStr) return 0;
        const s = String(artStr).trim();
        let total = 0;
        const hrMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|h)/i);
        const minMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:mins|min|m)(?!\w)/i);
        if (hrMatch) total += parseFloat(hrMatch[1]) * 60;
        if (minMatch) total += parseFloat(minMatch[1]);
        if (!hrMatch && !minMatch) {
            const num = parseFloat(s);
            if (!isNaN(num)) total += num;
        }
        return Math.round(total);
    };

    const formatTotalArtHrMins = (totalMins) => {
        const raw = Math.round(totalMins || 0);
        if (raw <= 0) return '0 Mins';
        const h = Math.floor(raw / 60);
        const m = raw % 60;
        if (h > 0 && m > 0) return `${h} Hr ${m} Mins`;
        if (h > 0) return `${h} Hr`;
        return `${m} Mins`;
    };

    const computedArtMins =
        Number(parsed.grandTotalArtMins) ||
        Number(fullPlan.grandTotalArtMins) ||
        chunks.reduce((s, ch) => s + (Number(ch.artTotalMins) || 0), 0) ||
        allDays.reduce((s, d) => s + (Number(d.artMins) || parseArtStringToMins(d.art)), 0);

    const resolvedGrandTotalArtHrMins =
        parsed.grandTotalArtHrMins ||
        fullPlan.grandTotalArtHrMins ||
        formatTotalArtHrMins(computedArtMins);

    return {
        id: apiData.id || null,
        chartName: apiData.banner_text || apiData.chart_name || parsed.chartName || fullPlan.bannerText || `MAIN CHART - ${allDays.length || 30} DAYS`,
        mdl: mod,
        fct,
        phs,
        maxPhases,
        selectedDateText:
            parsed.selectedDateText ||
            fullPlan.selectedDateText ||
            apiData.date ||
            parsed.createdDate ||
            apiData.created_at ||
            '',
        selectedTimeText: parsed.selectedTimeText || fullPlan.selectedTimeText || apiData.time || '',
        daysPerWeek: parsed.daysPerWeek || fullPlan.daysPerWeek || (chunks[0]?.days?.length || 5),
        selectedWeekdays: Array.isArray(parsed.selectedWeekdays)
            ? parsed.selectedWeekdays
            : Array.isArray(fullPlan.selectedWeekdays)
            ? fullPlan.selectedWeekdays
            : null,
        seg1Period: parsed.seg1Period || fullPlan.seg1Period || 'morning',
        seg2Period: parsed.seg2Period || fullPlan.seg2Period || 'morning',
        hasSeg1: parsed.hasSeg1 ?? fullPlan.hasSeg1 ?? true,
        hasSeg2: parsed.hasSeg2 ?? fullPlan.hasSeg2 ?? true,
        mainSlotCount: parsed.mainSlotCount ?? fullPlan.mainSlotCount ?? 2,
        mainSlotPeriods:
            parsed.mainSlotPeriods ||
            fullPlan.mainSlotPeriods ||
            ['morning', 'evening', 'evening'],
        grandTotalChapters: parsed.grandTotalChapters || fullPlan.grandTotalChapters || allDays.reduce((s, d) => s + (d.chap || 0), 0),
        grandTotalVerses: parsed.grandTotalVerses || fullPlan.grandTotalVerses || allDays.reduce((s, d) => s + (d.verse || 0), 0),
        grandTotalArtMins: computedArtMins,
        grandTotalArtHrMins: resolvedGrandTotalArtHrMins,
        chunks,
        allDays
    };
};

const ReadingPlanStudentView = ({
    embeddedMode = false,
    embeddedChartData = null,
    onFlipBack = null,
    onActiveDayChange = null,
    onPlayBookItem = null,
    activePlayingBook = null
} = {}) => {
    const location = useLocation();
    const navigate = useNavigate();
    const toast = useRef(null);

    const [plan, setPlan] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedDayNum, setSelectedDayNum] = useState(1);
    const [selectedMode, setSelectedMode] = useState('Daily ISI');
    const [organizationName, setOrganizationName] = useState('RLLT AND OEC');
    const [isEditingOrgName, setIsEditingOrgName] = useState(false);
    const orgInputRef = useRef(null);
    const [consoleViewMode, setConsoleViewMode] = useState('calendar'); // 'calendar' | 'list'
    const [viewLayout, setViewLayout] = useState('list'); // 'list' | 'grid'
    const [activeOrbIdx, setActiveOrbIdx] = useState(0); // ISI Sky Blue (#00b4ff) default
    const [showMenuDropdown, setShowMenuDropdown] = useState(false);
    const [activeInfoModal, setActiveInfoModal] = useState(null); // 'D' | 'N' | 'A' | null
    const [currentTime, setCurrentTime] = useState(() => new Date());
    const [userRole, setUserRole] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [completedDays, setCompletedDays] = useState(new Set());
    const [booksDB, setBooksDB] = useState([]);
    const [showDoneReport, setShowDoneReport] = useState(false);
    const [doneReportRecords, setDoneReportRecords] = useState([]);
    const [isDoneReportLoading, setIsDoneReportLoading] = useState(false);
    const viewOpenedAtRef = useRef(new Date());

    const host = 'http://' + window.location.hostname + ':8000';

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        axios
            .get(`${host}/api/me`, { withCredentials: true })
            .then((res) => {
                setUserRole(res.data.role);
                setCurrentUser(res.data);
            })
            .catch(() => {});

        axios
            .get(`${host}/api/books`, { withCredentials: true })
            .then((res) => {
                if (Array.isArray(res.data)) {
                    setBooksDB(res.data);
                }
            })
            .catch(() => {});
    }, [host]);

    useEffect(() => {
        const loadChart = async () => {
            if (embeddedMode) {
                setIsLoading(true);
                try {
                    if (embeddedChartData && embeddedChartData.assigned && embeddedChartData.state_payload) {
                        const loaded = extractPlanFromApiData(embeddedChartData);
                        setPlan(loaded);
                        setSelectedDayNum(1);
                    } else {
                        setPlan(null);
                    }
                } catch (err) {
                    console.error('Error parsing embedded SHEMA chart:', err);
                    setPlan(null);
                } finally {
                    setIsLoading(false);
                }
                return;
            }

            setIsLoading(true);
            try {
                if (location.state?.readingPlanId) {
                    const res = await axios.get(`${host}/api/charts/reading-plans/${location.state.readingPlanId}`, {
                        withCredentials: true
                    });
                    if (res.data) {
                        const loaded = extractPlanFromApiData(res.data);
                        setPlan(loaded);
                        setSelectedDayNum(1);
                        return;
                    }
                }

                if (location.state?.generatedPlan) {
                    const loaded = extractPlanFromApiData({
                        state_payload: { fullPlan: location.state.generatedPlan },
                        module: location.state.generatedPlan.mdl,
                        facet: location.state.generatedPlan.fct,
                        phase: location.state.generatedPlan.phs,
                        banner_text: location.state.bannerText
                    });
                    setPlan(loaded);
                    setSelectedDayNum(1);
                    return;
                }

                if (location.state?.preselect) {
                    const { module: m, facet: f, phase: p } = location.state.preselect;
                    const res = await axios.get(`${host}/api/charts/sync/${m}/${f}/${p}`, {
                        withCredentials: true
                    });
                    if (res.data) {
                        const loaded = extractPlanFromApiData(res.data);
                        setPlan(loaded);
                        setSelectedDayNum(1);
                        return;
                    }
                }

                const cachedStr = sessionStorage.getItem('latest_reading_plan');
                if (cachedStr) {
                    const cached = JSON.parse(cachedStr);
                    const loaded = extractPlanFromApiData({
                        state_payload: { fullPlan: cached },
                        module: cached.mdl,
                        facet: cached.fct,
                        phase: cached.phs
                    });
                    if (loaded && loaded.allDays.length > 0) {
                        setPlan(loaded);
                        setSelectedDayNum(1);
                        return;
                    }
                }

                const listRes = await axios.get(`${host}/api/charts/reading-plans`, {
                    withCredentials: true
                });
                const list = Array.isArray(listRes.data) ? listRes.data : [];
                if (list.length > 0) {
                    const firstRes = await axios.get(`${host}/api/charts/reading-plans/${list[0].id}`, {
                        withCredentials: true
                    });
                    if (firstRes.data) {
                        setPlan(extractPlanFromApiData(firstRes.data));
                        setSelectedDayNum(1);
                    }
                }
            } catch (err) {
                console.error('Error loading chart for Student View:', err);
                toast.current?.show({
                    severity: 'error',
                    summary: 'Load Failed',
                    detail: 'Could not load Reading Plan chart for Student View.',
                    life: 3000
                });
            } finally {
                setIsLoading(false);
            }
        };

        loadChart();
    }, [location.state, host, embeddedMode, embeddedChartData]);

    // Load & persist completed days in localStorage per chart
    const storageKey = useMemo(() => {
        if (!plan) return 'rllt_student_view_done_default';
        return `rllt_student_view_done_${plan.id || `${plan.mdl}_${plan.fct}_${plan.phs}`}`;
    }, [plan]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) {
                setCompletedDays(new Set(JSON.parse(raw)));
            } else {
                setCompletedDays(new Set());
            }
            const savedHeaderTitle = localStorage.getItem(`${storageKey}_header_title`);
            setOrganizationName(savedHeaderTitle && savedHeaderTitle.trim() ? savedHeaderTitle.trim() : 'RLLT AND OEC');
        } catch (e) {
            setCompletedDays(new Set());
            setOrganizationName('RLLT AND OEC');
        }
    }, [storageKey]);

    const computeSessionDuration = (startTimeStr, endDateObj) => {
        const endDate = endDateObj instanceof Date && !isNaN(endDateObj) ? endDateObj : new Date();
        const rawH = endDate.getHours();
        const period = rawH >= 12 ? 'PM' : 'AM';
        const h12 = rawH % 12 === 0 ? 12 : rawH % 12;
        const endTimeStr = `${String(h12).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')} ${period}`;

        let startSec = null;
        if (startTimeStr) {
            const s = String(startTimeStr).trim().toUpperCase();
            const m12 = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/);
            const m24 = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
            if (m12) {
                let hh = parseInt(m12[1], 10);
                if (m12[4] === 'PM' && hh !== 12) hh += 12;
                if (m12[4] === 'AM' && hh === 12) hh = 0;
                startSec = hh * 3600 + parseInt(m12[2], 10) * 60 + (m12[3] ? parseInt(m12[3], 10) : 0);
            } else if (m24) {
                startSec = parseInt(m24[1], 10) * 3600 + parseInt(m24[2], 10) * 60 + (m24[3] ? parseInt(m24[3], 10) : 0);
            }
        }
        if (startSec === null) {
            const opened = viewOpenedAtRef.current || endDate;
            startSec = opened.getHours() * 3600 + opened.getMinutes() * 60 + opened.getSeconds();
        }
        const endSec = endDate.getHours() * 3600 + endDate.getMinutes() * 60 + endDate.getSeconds();
        let diffSec = endSec - startSec;
        if (diffSec < 0) diffSec += 24 * 3600;
        const hrs = Math.floor(diffSec / 3600);
        const mins = Math.floor((diffSec % 3600) / 60);
        const secs = diffSec % 60;
        let display = `${secs} Secs`;
        if (hrs > 0 && mins > 0) display = `${hrs} Hr ${mins} Mins`;
        else if (hrs > 0) display = `${hrs} Hr`;
        else if (mins > 0) display = `${mins} Mins`;
        return {
            startTime: startTimeStr || endTimeStr,
            endTime: endTimeStr,
            durationMinutes: Math.round((diffSec / 60) * 100) / 100,
            durationDisplay: display
        };
    };

    const toggleDayDone = async () => {
        const nowDone = new Date();
        const chartIdKey = plan?.id || location.state?.readingPlanId || `m${plan?.mdl || 5}_f${plan?.fct || 2}_p${plan?.phs || 1}`;
        const timing = computeSessionDuration(plan?.selectedTimeText || '', nowDone);

        setCompletedDays((prev) => {
            const next = new Set(prev);
            next.add(selectedDayNum);
            try {
                localStorage.setItem(storageKey, JSON.stringify([...next]));
            } catch (e) {}
            return next;
        });

        try {
            if (currentUser?.id) {
                await axios.post(
                    `${host}/api/charts/reading-plans/${encodeURIComponent(chartIdKey)}/students/done`,
                    {
                        student_ids: [String(currentUser.id)],
                        day: selectedDayNum,
                        module: Number(plan?.mdl) || 5,
                        facet: Number(plan?.fct) || 2,
                        phase: Number(plan?.phs) || 1,
                        chart_name: plan?.chartName || `MAIN CHART - ${totalDays} DAYS`,
                        start_time: timing.startTime,
                        end_time: timing.endTime,
                        duration_minutes: timing.durationMinutes,
                        duration_display: timing.durationDisplay,
                        is_bulk: false
                    },
                    { withCredentials: true }
                );
            }

            toast.current?.show({
                severity: 'success',
                summary: 'Done Updated',
                detail: `Your Day ${selectedDayNum} done status has been updated.`,
                life: 3000
            });
        } catch (err) {
            console.error('Error recording Done status:', err);
            toast.current?.show({
                severity: 'success',
                summary: 'Done Updated',
                detail: `Your Day ${selectedDayNum} done status has been updated.`,
                life: 3000
            });
        }
    };

    const totalDays = plan?.allDays?.length || 30;
    const activeDayObj = useMemo(() => {
        if (!plan || !Array.isArray(plan.allDays) || plan.allDays.length === 0) {
            return {
                dayIndex: selectedDayNum,
                weekNumber: Math.ceil(selectedDayNum / 5),
                teamLabel: `TEAM / WEEK - ${Math.ceil(selectedDayNum / 5)}`,
                promiseInput: 'I WILL MAKE YOU A GREAT NATION: GEN 12:2',
                m1b: 'PRO 1',
                m1t: '3.05',
                m2b: 'PSA 1-3',
                m2t: '5m',
                m3b_morning: 'GEN 1-3',
                m3t_morning: '12m',
                m3b_evening: 'MAT 1-2',
                m3t_evening: '10m',
                chap: 9,
                verse: 210,
                art: '30m'
            };
        }
        return (
            plan.allDays.find((d, idx) => Number(d.dayIndex || idx + 1) === Number(selectedDayNum)) ||
            plan.allDays[selectedDayNum - 1] ||
            plan.allDays[0]
        );
    }, [plan, selectedDayNum]);

    // Build Short-Form -> Full Book Name map from the RLLT `books` table (/api/books), with canonical fallback
    const bookShortFormMap = useMemo(() => {
        const map = new Map();

        // 1. Canonical fallback aliases (used if /api/books is still loading or for extra variants)
        BIBLE_BOOKS_CANONICAL.forEach((b) => {
            const fullName = b.name;
            b.aliases.forEach((alias) => {
                const norm = alias.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
                const compact = norm.replace(/\s+/g, '');
                if (norm) map.set(norm, fullName);
                if (compact) map.set(compact, fullName);
            });
            const fullNorm = fullName.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
            map.set(fullNorm, fullName);
            map.set(fullNorm.replace(/\s+/g, ''), fullName);
        });

        // 2. Database RLLT `books` table entries take top priority (exact stored full names & short forms)
        if (Array.isArray(booksDB) && booksDB.length > 0) {
            booksDB.forEach((b) => {
                const fullName = String(b?.name || '').trim();
                if (!fullName) return;
                const fullNorm = fullName.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
                map.set(fullNorm, fullName);
                map.set(fullNorm.replace(/\s+/g, ''), fullName);

                const shortForm = String(b?.short_form || '').trim();
                if (shortForm) {
                    const sfNorm = shortForm.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
                    const sfCompact = sfNorm.replace(/\s+/g, '');
                    if (sfNorm) map.set(sfNorm, fullName);
                    if (sfCompact) map.set(sfCompact, fullName);
                }
            });
        }

        return map;
    }, [booksDB]);

    const expandBookShortForms = useMemo(() => {
        const expandSegment = (seg) => {
            const trimmed = String(seg || '').trim();
            if (!trimmed) return '';

            // 1. Direct exact match for the whole token (e.g. "GEN", "PSA119", "DPSA")
            const wholeNorm = trimmed.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
            const wholeCompact = wholeNorm.replace(/\s+/g, '');
            if (bookShortFormMap.has(wholeNorm)) return bookShortFormMap.get(wholeNorm);
            if (bookShortFormMap.has(wholeCompact)) return bookShortFormMap.get(wholeCompact);

            // 2. Alphanumeric short-form with digits followed by space + chapters (e.g. "PSA119 1-20")
            const alphaNumMatch = trimmed.match(/^([A-Za-z]+\d+)\s+(.+)$/);
            if (alphaNumMatch) {
                const keyNorm = alphaNumMatch[1].toUpperCase().replace(/\./g, '').trim();
                if (bookShortFormMap.has(keyNorm)) {
                    return `${bookShortFormMap.get(keyNorm)} ${alphaNumMatch[2].trim()}`;
                }
            }

            // 3. Standard book short-form + optional chapter/verse suffix (e.g. "PRO 1", "PSA 1-3", "1SA 1-5", "1 SAM 1:1-10")
            const m = trimmed.match(/^([1-3]?\s*[A-Za-z][A-Za-z.\s]*?)(\s*\d.*)?$/);
            if (m) {
                const prefixRaw = m[1] || '';
                const suffixRaw = (m[2] || '').trim();
                const prefixNorm = prefixRaw.toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
                const prefixCompact = prefixNorm.replace(/\s+/g, '');
                const fullName = bookShortFormMap.get(prefixNorm) || bookShortFormMap.get(prefixCompact);
                if (fullName) {
                    return suffixRaw ? `${fullName} ${suffixRaw}` : fullName;
                }
            }

            return trimmed;
        };

        return (rawText) => {
            if (!rawText) return '';
            // Preserve multi-book separators (&, ;, +, /) while expanding each book segment
            return String(rawText)
                .split(/(\s*[&;+/]\s*)/)
                .map((part, idx) => (idx % 2 === 1 ? part : expandSegment(part)))
                .join('')
                .trim();
        };
    }, [bookShortFormMap]);

    // Extract Morning & Evening reading items for the selected day (with full book names from RLLT `books` table)
    const { morningItems, eveningItems } = useMemo(() => {
        const morn = [];
        const even = [];
        if (!activeDayObj) return { morningItems: morn, eveningItems: even };

        const pushEntries = (targetArr, rawBookStr, rawTimeStr) => {
            if (!rawBookStr) return;
            const parts = String(rawBookStr)
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean);
            if (parts.length <= 1) {
                targetArr.push({ book: expandBookShortForms(rawBookStr), time: rawTimeStr || '' });
            } else {
                parts.forEach((part, idx) => {
                    targetArr.push({
                        book: expandBookShortForms(part),
                        time: idx === 0 ? rawTimeStr || '' : ''
                    });
                });
            }
        };

        const seg1Period = plan?.seg1Period || 'morning';
        const seg2Period = plan?.seg2Period || 'morning';
        const mainPeriods = Array.isArray(plan?.mainSlotPeriods)
            ? plan.mainSlotPeriods
            : ['morning', 'evening', 'evening'];

        if (activeDayObj.m1b) {
            pushEntries(seg1Period === 'evening' ? even : morn, activeDayObj.m1b, activeDayObj.m1t);
        }
        if (activeDayObj.m2b) {
            pushEntries(seg2Period === 'evening' ? even : morn, activeDayObj.m2b, activeDayObj.m2t);
        }

        if (Array.isArray(activeDayObj.mainSlots) && activeDayObj.mainSlots.length > 0) {
            activeDayObj.mainSlots.forEach((sl, idx) => {
                if (!sl || !sl.bookText) return;
                const period = sl.period || mainPeriods[idx] || (idx === 0 ? 'morning' : 'evening');
                pushEntries(period === 'evening' ? even : morn, sl.bookText, sl.timeText);
            });
        } else {
            if (activeDayObj.m3b_morning) {
                const p0 = mainPeriods[0] || 'morning';
                pushEntries(p0 === 'evening' ? even : morn, activeDayObj.m3b_morning, activeDayObj.m3t_morning);
            }
            if (activeDayObj.m3b_evening) {
                const p1 = mainPeriods[1] || 'evening';
                pushEntries(p1 === 'evening' ? even : morn, activeDayObj.m3b_evening, activeDayObj.m3t_evening);
            }
            if (activeDayObj.m3b_slot3) {
                const p2 = mainPeriods[2] || 'evening';
                pushEntries(p2 === 'evening' ? even : morn, activeDayObj.m3b_slot3, activeDayObj.m3t_slot3);
            }
        }

        return { morningItems: morn, eveningItems: even };
    }, [activeDayObj, plan, expandBookShortForms]);

    // Build schedule rows where Morning and Evening are NON-NUMBERED section headings,
    // followed by their respective numbered reading list items (1, 2, 3...)
    const scheduleSlots = useMemo(() => {
        const rows = [];

        if (selectedMode !== 'Evening Only') {
            rows.push({ type: 'morning_header', label: 'Morning' });
            if (morningItems.length > 0) {
                morningItems.forEach((item, idx) => {
                    rows.push({
                        type: 'reading',
                        period: 'morning',
                        serialNum: idx + 1,
                        book: item.book,
                        time: item.time
                    });
                });
            } else {
                rows.push({ type: 'empty_notice', period: 'morning', text: 'No Morning Readings' });
            }
        }

        if (selectedMode !== 'Morning Only') {
            rows.push({ type: 'evening_header', label: 'Evening' });
            if (eveningItems.length > 0) {
                eveningItems.forEach((item, idx) => {
                    rows.push({
                        type: 'reading',
                        period: 'evening',
                        serialNum: idx + 1,
                        book: item.book,
                        time: item.time
                    });
                });
            } else {
                rows.push({ type: 'empty_notice', period: 'evening', text: 'No Evening Readings' });
            }
        }

        return rows;
    }, [morningItems, eveningItems, selectedMode]);

    useEffect(() => {
        if (typeof onActiveDayChange === 'function' && plan) {
            onActiveDayChange({
                dayNum: selectedDayNum,
                morningItems,
                eveningItems
            });
        }
    }, [selectedDayNum, morningItems, eveningItems, plan, onActiveDayChange]);

    // Extract all unique books across the entire chart in canonical order for One Day Seminar view,
    // split evenly into Morning (first half) and Evening (second half) matching the reference screenshot
    const { seminarMorningBooks, seminarEveningBooks } = useMemo(() => {
        const daysList = Array.isArray(plan?.allDays) && plan.allDays.length > 0 ? plan.allDays : [];
        const uniqueMap = new Map();

        const collectRawStr = (str) => {
            if (!str) return;
            String(str)
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .forEach((part) => {
                    const info = resolveBookCanonicalInfo(part);
                    if (info && info.name && !uniqueMap.has(info.name)) {
                        uniqueMap.set(info.name, info);
                    }
                });
        };

        daysList.forEach((d) => {
            collectRawStr(d.m1b);
            collectRawStr(d.m2b);
            if (Array.isArray(d.mainSlots) && d.mainSlots.length > 0) {
                d.mainSlots.forEach((sl) => collectRawStr(sl?.bookText));
            } else {
                collectRawStr(d.m3b_morning);
                collectRawStr(d.m3b_evening);
                collectRawStr(d.m3b_slot3);
            }
        });

        const sortedBooks = [...uniqueMap.values()]
            .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
            .map((b) => b.name);

        if (sortedBooks.length <= 1) {
            return {
                seminarMorningBooks: morningItems.map((m) => m.book),
                seminarEveningBooks: eveningItems.map((e) => e.book)
            };
        }

        const mid = Math.ceil(sortedBooks.length / 2);
        return {
            seminarMorningBooks: sortedBooks.slice(0, mid),
            seminarEveningBooks: sortedBooks.slice(mid)
        };
    }, [plan?.allDays, morningItems, eveningItems]);

    // Compute exact scheduled calendar Date for every chart Day (1..totalDays),
    // honoring per-day isoDate and custom selectedWeekdays (e.g. Mon/Wed/Fri or Tue/Thu/Fri)
    const startDate = useMemo(() => parseStartDate(plan?.selectedDateText), [plan?.selectedDateText]);

    const { scheduledDayDates, dateToChartDayMap } = useMemo(() => {
        const toIsoKey = (d) =>
            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const parseIsoLocal = (isoStr) => {
            if (!isoStr || typeof isoStr !== 'string') return null;
            const m = isoStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!m) return null;
            return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
        };

        const daysList = Array.isArray(plan?.allDays) ? plan.allDays : [];
        const count = Math.max(1, totalDays);
        const hasExplicitIsoDates = daysList.length > 0 && daysList.some((d) => Boolean(d?.isoDate));
        const customWeekdays =
            Array.isArray(plan?.selectedWeekdays) && plan.selectedWeekdays.length > 0
                ? new Set(plan.selectedWeekdays.map(Number))
                : null;

        const datesArr = [];
        if (hasExplicitIsoDates) {
            for (let i = 0; i < count; i++) {
                const parsedIso = parseIsoLocal(daysList[i]?.isoDate);
                if (parsedIso) {
                    datesArr.push(parsedIso);
                } else {
                    const fallbackBase = datesArr.length > 0 ? datesArr[datesArr.length - 1] : startDate;
                    datesArr.push(
                        new Date(
                            fallbackBase.getFullYear(),
                            fallbackBase.getMonth(),
                            fallbackBase.getDate() + (datesArr.length > 0 ? 1 : i)
                        )
                    );
                }
            }
        } else if (customWeekdays) {
            const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
            let safety = 0;
            const maxSteps = Math.max(count * 8, 36600);
            while (datesArr.length < count && safety < maxSteps) {
                if (customWeekdays.has(cursor.getDay())) {
                    datesArr.push(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
                }
                cursor.setDate(cursor.getDate() + 1);
                safety++;
            }
        } else {
            for (let i = 0; i < count; i++) {
                datesArr.push(new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i));
            }
        }

        const map = new Map();
        datesArr.forEach((dt, idx) => {
            map.set(toIsoKey(dt), idx + 1);
        });

        return { scheduledDayDates: datesArr, dateToChartDayMap: map };
    }, [plan?.allDays, plan?.selectedWeekdays, startDate, totalDays]);

    const activeCalendarDate = useMemo(() => {
        return (
            scheduledDayDates[selectedDayNum - 1] ||
            new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + (selectedDayNum - 1))
        );
    }, [scheduledDayDates, startDate, selectedDayNum]);

    const [calendarViewMonth, setCalendarViewMonth] = useState(() => ({
        year: new Date().getFullYear(),
        month: new Date().getMonth()
    }));

    // Sync displayed calendar month whenever activeCalendarDate (or selectedDayNum / startDate) changes
    useEffect(() => {
        setCalendarViewMonth({
            year: activeCalendarDate.getFullYear(),
            month: activeCalendarDate.getMonth()
        });
    }, [activeCalendarDate]);

    const handlePrevMonth = () => {
        setCalendarViewMonth((prev) => {
            const d = new Date(prev.year, prev.month - 1, 1);
            return { year: d.getFullYear(), month: d.getMonth() };
        });
    };

    const handleNextMonth = () => {
        setCalendarViewMonth((prev) => {
            const d = new Date(prev.year, prev.month + 1, 1);
            return { year: d.getFullYear(), month: d.getMonth() };
        });
    };

    const activeMonth = calendarViewMonth.month;
    const activeMonthName = MONTH_NAMES[activeMonth];
    const activeYear = calendarViewMonth.year;
    const isViewingActiveDayMonth =
        activeYear === activeCalendarDate.getFullYear() && activeMonth === activeCalendarDate.getMonth();
    const activeWeekdayIdx = isViewingActiveDayMonth ? activeCalendarDate.getDay() : -1; // 0=SUN .. 6=SAT
    const daysInActiveMonth = useMemo(() => {
        return new Date(activeYear, activeMonth + 1, 0).getDate();
    }, [activeYear, activeMonth]);

    // Calendar month grid aligned to weekday columns (SUN..SAT) for activeYear & activeMonth.
    // Highlights ONLY the exact scheduled training dates for this chart (respecting selected weekdays).
    const calendarCells = useMemo(() => {
        const cells = [];
        const firstDayWeekday = new Date(activeYear, activeMonth, 1).getDay(); // 0=SUN .. 6=SAT
        for (let i = 0; i < firstDayWeekday; i++) {
            cells.push(null);
        }
        for (let calDate = 1; calDate <= daysInActiveMonth; calDate++) {
            const isoKey = `${activeYear}-${String(activeMonth + 1).padStart(2, '0')}-${String(calDate).padStart(2, '0')}`;
            const mappedDayNum = dateToChartDayMap.get(isoKey) || null;
            const isChartDay = mappedDayNum !== null && mappedDayNum >= 1 && mappedDayNum <= totalDays;
            cells.push({
                calDate,
                chartDayNum: isChartDay ? mappedDayNum : null,
                isChartDay,
                isDayOne: mappedDayNum === 1,
                isSelected: isViewingActiveDayMonth && calDate === activeCalendarDate.getDate()
            });
        }
        const totalGridCells = Math.max(35, Math.ceil(cells.length / 7) * 7);
        while (cells.length < totalGridCells) {
            cells.push(null);
        }
        return cells;
    }, [daysInActiveMonth, activeYear, activeMonth, dateToChartDayMap, totalDays, activeCalendarDate, isViewingActiveDayMonth]);

    // Format live clock as HH:MM:SS AM/PM
    const clockParts = useMemo(() => {
        const rawH = currentTime.getHours();
        const h12 = rawH % 12 === 0 ? 12 : rawH % 12;
        const hh = String(h12).padStart(2, '0');
        const mm = String(currentTime.getMinutes()).padStart(2, '0');
        const ss = String(currentTime.getSeconds()).padStart(2, '0');
        const ampm = rawH >= 12 ? 'PM' : 'AM';
        return { timeStr: `${hh}:${mm}:${ss}`, ampm };
    }, [currentTime]);

    const baseRoute = userRole === 'student' ? '/dashboard/student' : '/admin';
    const isCurrentDayDone = completedDays.has(selectedDayNum);
    const defaultBlueOrb = TRANSFORMATION_ORBS[0]; // Fixed Sky Blue (#00b4ff) for outer chart chassis & panels
    const activeOrb = TRANSFORMATION_ORBS[activeOrbIdx] || TRANSFORMATION_ORBS[0]; // Dynamic color for Day & Calendar Date

    const handleNextDay = () => {
        setSelectedDayNum((prev) => (prev >= totalDays ? 1 : prev + 1));
    };

    const handlePrevDay = () => {
        setSelectedDayNum((prev) => (prev <= 1 ? totalDays : prev - 1));
    };

    // Build normalized chart payload with exact Morning/Evening reading lists for SMT Page & TTomT Player
    const buildPlayerNavigationState = () => {
        const sourceDays =
            plan && Array.isArray(plan.allDays) && plan.allDays.length > 0
                ? plan.allDays
                : [activeDayObj];

        const seg1Period = plan?.seg1Period || 'morning';
        const seg2Period = plan?.seg2Period || 'morning';
        const mainPeriods = Array.isArray(plan?.mainSlotPeriods)
            ? plan.mainSlotPeriods
            : ['morning', 'evening', 'evening'];

        const normalizedDays = sourceDays.map((d, idx) => {
            const dayNum = Number(d.dayIndex || d.day || idx + 1);
            const morningRaw = [];
            const eveningRaw = [];
            const morningMain = [];
            const eveningMain = [];
            const allMain = [];

            const pushTo = (period, val, isMain = false) => {
                const cleaned = String(val || '').trim();
                if (!cleaned) return;
                if (period === 'evening') {
                    eveningRaw.push(cleaned);
                    if (isMain) eveningMain.push(cleaned);
                } else {
                    morningRaw.push(cleaned);
                    if (isMain) morningMain.push(cleaned);
                }
                if (isMain) allMain.push(cleaned);
            };

            if (d.m1b) pushTo(seg1Period, d.m1b, false);
            if (d.m2b) pushTo(seg2Period, d.m2b, false);

            if (Array.isArray(d.mainSlots) && d.mainSlots.length > 0) {
                d.mainSlots.forEach((sl, sIdx) => {
                    if (!sl || !sl.bookText) return;
                    const period = sl.period || mainPeriods[sIdx] || (sIdx === 0 ? 'morning' : 'evening');
                    pushTo(period, sl.bookText, true);
                });
            } else {
                if (d.m3b_morning) pushTo(mainPeriods[0] || 'morning', d.m3b_morning, true);
                if (d.m3b_evening) pushTo(mainPeriods[1] || 'evening', d.m3b_evening, true);
                if (d.m3b_slot3) pushTo(mainPeriods[2] || 'evening', d.m3b_slot3, true);
            }

            return {
                day: dayNum,
                m1b: d.m1b || '',
                m2b: d.m2b || '',
                m3b: allMain.join(', '),
                m3b_morning: morningMain.join(', '),
                m3b_evening: eveningMain.join(', '),
                m3b_slot3: d.m3b_slot3 || '',
                morningRaw,
                eveningRaw,
                chap: d.chap || 0,
                verse: d.verse || 0,
                art: d.art || ''
            };
        });

        const chunkSize = Math.max(1, Number(plan?.daysPerWeek) || 5);
        const chunksPayload = [];
        for (let i = 0; i < normalizedDays.length; i += chunkSize) {
            chunksPayload.push({
                days: normalizedDays.slice(i, i + chunkSize)
            });
        }

        return {
            chartId: plan?.id || null,
            payload: JSON.stringify(chunksPayload),
            module: plan?.mdl || 5,
            facet: plan?.fct || 2,
            phase: plan?.phs || 1,
            filter: 'reading_plan',
            initialDay: selectedDayNum
        };
    };

    const handleOpenSMT = () => {
        if (embeddedMode && userRole === 'shema_user') {
            if (onFlipBack) onFlipBack();
            return;
        }
        const smtPath = `${baseRoute}/book-index?days=${totalDays}`;
        navigate(smtPath, { state: buildPlayerNavigationState() });
    };

    const handleOpenChartStudents = () => {
        if (embeddedMode && userRole === 'shema_user') return;
        const csPath = `${baseRoute}/reading-plan/chart-students`;
        navigate(csPath, {
            state: {
                readingPlanId: plan?.id || location.state?.readingPlanId || null,
                chartName: plan?.chartName || `MAIN CHART - ${totalDays} DAYS`,
                module: plan?.mdl || 5,
                facet: plan?.fct || 2,
                phase: plan?.phs || 1,
                totalDays,
                selectedDay: selectedDayNum,
                startDate: plan?.selectedDateText || '',
                startTime: plan?.selectedTimeText || ''
            }
        });
    };

    const handleOpenTTomT = () => {
        if (embeddedMode && userRole === 'shema_user') {
            if (onFlipBack) onFlipBack();
            return;
        }
        const ttomtPath = `${baseRoute}/ttomt-player?days=${totalDays}`;
        navigate(ttomtPath, { state: buildPlayerNavigationState() });
    };

    return (
        <div
            className={
                embeddedMode
                    ? 'w-full bg-transparent p-0 flex flex-col items-center justify-center font-sans select-none'
                    : 'min-h-screen bg-white p-2 sm:p-5 flex flex-col items-center justify-center font-sans select-none overflow-x-hidden'
            }
        >
            <Toast ref={toast} />

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Orbitron:ital,wght@0,700;0,800;0,900;1,800;1,900&family=Rajdhani:wght@600;700&display=swap');
                @import url('https://fonts.cdnfonts.com/css/dseg7-classic');

                .rllt-digital-clock {
                    font-family: 'DSEG7 Classic', 'Orbitron', 'Rajdhani', monospace;
                    font-style: italic;
                    letter-spacing: 0.06em;
                }

                /* Outer Deep Midnight-Blue/Black Chassis with Fixed Default Blue Glowing Neon Rim */
                .rllt-outer-chassis {
                    background:
                        radial-gradient(ellipse at 50% 0%, rgba(var(--frame-glow-rgb, 0, 180, 255), 0.38) 0%, transparent 45%),
                        radial-gradient(ellipse at 50% 100%, rgba(var(--frame-outer-rgb, 0, 140, 220), 0.4) 0%, transparent 45%),
                        radial-gradient(circle at 0% 50%, rgba(var(--frame-glow-rgb, 0, 180, 255), 0.32) 0%, transparent 35%),
                        radial-gradient(circle at 100% 50%, rgba(var(--frame-glow-rgb, 0, 180, 255), 0.32) 0%, transparent 35%),
                        linear-gradient(180deg, #02113a 0%, #010820 18%, #000412 50%, #010820 82%, #02123d 100%);
                    border: 2.5px solid var(--frame-pale, #c7efff);
                    box-shadow:
                        0 0 0 3px var(--frame-dark, #005b9e),
                        0 0 0 5.5px var(--frame-mid, #00b4ff),
                        0 0 28px rgba(var(--frame-outer-rgb, 0, 140, 220), 0.95),
                        0 0 55px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.65),
                        inset 0 0 24px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.85),
                        inset 0 0 6px rgba(255, 255, 255, 0.9);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease, background 0.35s ease;
                }

                /* Inner Neon Track Frame inside the Outer Chassis */
                .rllt-inner-neon-shell {
                    background:
                        linear-gradient(180deg, rgba(var(--frame-outer-rgb, 0, 140, 220), 0.35) 0%, rgba(1, 8, 28, 0.86) 14%, rgba(1, 7, 24, 0.92) 86%, rgba(var(--frame-outer-rgb, 0, 140, 220), 0.38) 100%);
                    border: 2px solid var(--frame-bright, #7cd8ff);
                    box-shadow:
                        0 0 16px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.85),
                        inset 0 0 16px rgba(var(--frame-outer-rgb, 0, 140, 220), 0.55);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease;
                }

                /* Central Ice-Blue Screen Cavity (ONLY inside the middle window, matching reference!) */
                .rllt-ice-window {
                    background:
                        linear-gradient(128deg,
                            #7cbef8 0%,
                            #bce0ff 16%,
                            #eef8ff 30%,
                            #a2d1fb 46%,
                            #e0f2ff 62%,
                            #91c9fa 78%,
                            #cde8ff 92%,
                            #7bb8f5 100%
                        );
                    border: 2.5px solid var(--frame-bright, #7cd8ff);
                    box-shadow:
                        0 0 0 2px var(--frame-dark, #005b9e),
                        0 0 18px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.85),
                        inset 0 2px 10px rgba(255, 255, 255, 0.95),
                        inset 0 0 22px rgba(var(--frame-outer-rgb, 0, 140, 220), 0.38);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease;
                }

                .rllt-schedule-frame {
                    background: linear-gradient(180deg, #eff8ff 0%, #d4ebff 52%, #b5dbfb 100%);
                    border: 2.5px solid var(--frame-pale, #c7efff);
                    box-shadow:
                        0 0 0 2px var(--frame-dark, #005b9e),
                        0 0 16px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.85),
                        0 6px 18px rgba(1, 16, 52, 0.55),
                        inset 0 2px 6px rgba(255, 255, 255, 0.95);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease;
                }

                .rllt-day-pill {
                    background: linear-gradient(180deg, #ffffff 0%, var(--frame-light, #f0f9ff) 46%, var(--frame-soft, #bae6fd) 100%);
                    box-shadow:
                        0 5px 12px rgba(2, 22, 72, 0.45),
                        0 0 0 2.5px var(--frame-dark, #005b9e),
                        0 0 16px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.65),
                        inset 0 2px 4px rgba(255, 255, 255, 1),
                        inset 0 -3px 6px rgba(var(--frame-outer-rgb, 0, 140, 220), 0.35);
                    transition: background 0.35s ease, box-shadow 0.35s ease;
                }

                /* Dynamic Transformation-Colored Day Banner Pill */
                .rllt-day-pill-themed {
                    background: linear-gradient(180deg, #ffffff 0%, var(--orb-light, #f0f9ff) 35%, var(--orb-soft, #bae6fd) 100%);
                    box-shadow:
                        0 5px 12px rgba(2, 22, 72, 0.45),
                        0 0 0 2.5px var(--orb-mid, #00b4ff),
                        0 0 18px rgba(var(--orb-glow-rgb, 0, 180, 255), 0.78),
                        inset 0 2px 4px rgba(255, 255, 255, 1),
                        inset 0 -3px 8px rgba(var(--orb-outer-rgb, 0, 140, 220), 0.45);
                    transition: background 0.35s ease, box-shadow 0.35s ease;
                }

                .rllt-cal-cell {
                    background: linear-gradient(180deg, #f7fbff 0%, #d6eafd 100%);
                    box-shadow:
                        0 2.5px 5px rgba(8, 34, 88, 0.28),
                        inset 0 1.5px 2px rgba(255, 255, 255, 1),
                        inset 0 -1.5px 2px rgba(59, 130, 246, 0.25);
                }

                .rllt-cal-cell-active {
                    background: linear-gradient(180deg, var(--orb-mid, #00b4ff) 0%, var(--orb-dark, #005b9e) 100%);
                    box-shadow:
                        0 0 14px rgba(var(--orb-glow-rgb, 0, 180, 255), 0.95),
                        0 3px 6px rgba(2, 10, 38, 0.65),
                        inset 0 1.5px 3px var(--orb-pale, #c7efff),
                        inset 0 -2px 5px var(--orb-bright, #7cd8ff);
                    transition: background 0.35s ease, box-shadow 0.35s ease;
                }

                .rllt-clock-dial {
                    border: 2.5px solid var(--frame-bright, #7cd8ff);
                    box-shadow:
                        0 0 20px rgba(var(--frame-glow-rgb, 0, 180, 255), 1),
                        inset 0 0 12px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.75);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease;
                }

                /* Deep Jet-Black-to-Royal-Navy Glossy Pillar with Fixed Default Blue Neon Border */
                .rllt-pillar-box {
                    background: linear-gradient(180deg, #072866 0%, #020c26 18%, #000412 52%, #020d29 84%, #062560 100%);
                    border: 2.5px solid var(--frame-bright, #7cd8ff);
                    box-shadow:
                        0 0 0 2px var(--frame-dark, #005b9e),
                        0 0 18px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.95),
                        inset 0 0 14px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.55),
                        inset 0 2px 5px rgba(255, 255, 255, 0.7);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease;
                }

                /* Glossy Jet-Black-to-Navy DONE Capsule with Fixed Default Blue Double Ring */
                .rllt-done-outer {
                    background: linear-gradient(180deg, var(--frame-bright, #7cd8ff) 0%, var(--frame-mid, #00b4ff) 45%, var(--frame-dark, #005b9e) 100%);
                    box-shadow:
                        0 0 18px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.95),
                        0 5px 14px rgba(1, 14, 42, 0.75),
                        inset 0 2px 4px rgba(255, 255, 255, 0.95);
                    transition: background 0.35s ease, box-shadow 0.35s ease;
                }

                .rllt-done-inner {
                    background: linear-gradient(180deg, #0d3e8f 0%, #031233 38%, #000410 100%);
                    border: 2px solid var(--frame-bright, #7cd8ff);
                    box-shadow:
                        inset 0 3px 6px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.5),
                        inset 0 -4px 10px rgba(var(--frame-glow-rgb, 0, 180, 255), 0.45);
                    transition: border-color 0.35s ease, box-shadow 0.35s ease;
                }
            `}</style>

            {/* Top Breadcrumb / Back Navigation Bar (hidden in embeddedMode) */}
            {!embeddedMode && (
                <div className="w-full max-w-[1040px] mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => navigate(`${baseRoute}/chart-listing/reading-plan`)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#071f46] hover:bg-[#0d2e66] text-cyan-200 border border-cyan-500/50 text-xs sm:text-sm font-bold transition-all shadow cursor-pointer"
                        >
                            <i className="pi pi-arrow-left text-xs"></i>
                            <span>Back to Reading Plan List</span>
                        </button>
                        {plan && (
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(`${baseRoute}/reading-plan/view`, {
                                        state: {
                                            readingPlanId: plan.id,
                                            preselect: {
                                                module: plan.mdl,
                                                facet: plan.fct,
                                                phase: plan.phs
                                            }
                                        }
                                    })
                                }
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#071f46] hover:bg-[#0d2e66] text-white border border-blue-400/40 text-xs sm:text-sm font-bold transition-all shadow cursor-pointer"
                            >
                                <i className="pi pi-table text-xs text-cyan-300"></i>
                                <span>Table View</span>
                            </button>
                        )}
                    </div>

                    {plan && (
                        <div className="text-xs sm:text-sm font-extrabold text-[#0B2149] tracking-wider uppercase">
                            {plan.chartName} • {totalDays} Days
                        </div>
                    )}
                </div>
            )}

            {isLoading ? (
                <div className="w-full max-w-[1050px] h-[560px] rounded-[34px] rllt-outer-chassis flex flex-col items-center justify-center text-cyan-200">
                    <i className="pi pi-spin pi-spinner text-4xl text-cyan-400 mb-3"></i>
                    <p className="font-bold tracking-wider uppercase text-sm">Loading Student View...</p>
                </div>
            ) : embeddedMode && !plan ? (
                <div className="w-full max-w-[1060px] h-[520px] rounded-[34px] p-4 rllt-outer-chassis flex flex-col items-center justify-center text-center relative">
                    {onFlipBack && (
                        <button
                            type="button"
                            onClick={onFlipBack}
                            title="Flip Back"
                            className="absolute top-6 right-6 w-12 h-12 rounded-full bg-gradient-to-b from-[#174ea6] via-[#041230] to-[#00030c] border-[2.5px] border-[#80f8ff] text-white flex items-center justify-center shadow-[0_0_20px_rgba(0,225,255,0.95)] hover:scale-105 transition-transform cursor-pointer"
                        >
                            <i className="pi pi-info-circle text-2xl"></i>
                        </button>
                    )}
                    <i className="pi pi-calendar text-5xl text-cyan-300 mb-4"></i>
                    <h3 className="text-white text-xl font-black tracking-wider uppercase m-0 mb-2">No Chart Assigned Yet</h3>
                    <p className="text-cyan-100/80 text-sm max-w-md m-0">
                        Once an administrator assigns a Reading Plan chart to your SHEMA account, your full schedule will appear here.
                    </p>
                </div>
            ) : (
                /* ==================== OUTER MIDNIGHT-BLUE NEON CHASSIS ==================== */
                <div
                    className="w-full max-w-[1060px] rounded-[34px] p-[9px] sm:p-[11px] rllt-outer-chassis relative my-2"
                    style={{
                        '--frame-dark': defaultBlueOrb.darkRing,
                        '--frame-mid': defaultBlueOrb.midNeon,
                        '--frame-bright': defaultBlueOrb.brightRim,
                        '--frame-pale': defaultBlueOrb.paleEdge,
                        '--frame-glow-rgb': defaultBlueOrb.glowRgb,
                        '--frame-outer-rgb': defaultBlueOrb.outerRgb,
                        '--frame-light': defaultBlueOrb.lightBg,
                        '--frame-soft': defaultBlueOrb.softBg,
                        '--orb-dark': activeOrb.darkRing,
                        '--orb-mid': activeOrb.midNeon,
                        '--orb-bright': activeOrb.brightRim,
                        '--orb-pale': activeOrb.paleEdge,
                        '--orb-glow-rgb': activeOrb.glowRgb,
                        '--orb-outer-rgb': activeOrb.outerRgb,
                        '--orb-light': activeOrb.lightBg,
                        '--orb-soft': activeOrb.softBg,
                        '--orb-text': activeOrb.textColor
                    }}
                >
                    {/* Smooth Continuous Neon Edge Highlight Lines */}
                    <div
                        className="pointer-events-none absolute -top-[2px] left-12 right-12 h-[3px] opacity-90"
                        style={{
                            background: `linear-gradient(90deg, transparent 0%, ${defaultBlueOrb.paleEdge} 50%, transparent 100%)`
                        }}
                    ></div>
                    <div
                        className="pointer-events-none absolute -bottom-[2px] left-12 right-12 h-[3px] opacity-90"
                        style={{
                            background: `linear-gradient(90deg, transparent 0%, ${defaultBlueOrb.paleEdge} 50%, transparent 100%)`
                        }}
                    ></div>

                    {/* Inner Dark Chrome-Blue Neon Shell */}
                    <div className="w-full rounded-[24px] p-2 sm:p-2.5 rllt-inner-neon-shell relative">
                        {/* ==================== TOP HEADER BAR (Dark Midnight-Blue Zone) ==================== */}
                        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 mb-2.5">
                            {/* Left Parallel-Slanted Glossy Header Bar matching Reference */}
                            <div className="flex-1 min-w-[290px] h-[58px] sm:h-[64px] relative flex items-center justify-between gap-2 sm:gap-4 px-7 sm:px-10">
                                <svg
                                    className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                                    viewBox="0 0 690 64"
                                    preserveAspectRatio="none"
                                >
                                    <defs>
                                        <linearGradient id="hdrFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                            <stop offset="0%" stopColor="#0e4599" />
                                            <stop offset="28%" stopColor="#041840" />
                                            <stop offset="65%" stopColor="#010716" />
                                            <stop offset="100%" stopColor="#020c26" />
                                        </linearGradient>
                                        <linearGradient id="hdrOuterStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                                            <stop offset="0%" stopColor={defaultBlueOrb.brightRim} />
                                            <stop offset="22%" stopColor="#ffffff" />
                                            <stop offset="50%" stopColor={defaultBlueOrb.midNeon} />
                                            <stop offset="82%" stopColor="#ffffff" />
                                            <stop offset="100%" stopColor={defaultBlueOrb.brightRim} />
                                        </linearGradient>
                                        <filter id="hdrNeonGlow" x="-8%" y="-25%" width="116%" height="150%">
                                            <feDropShadow dx="0" dy="0" stdDeviation="4.5" floodColor={defaultBlueOrb.midNeon} floodOpacity="0.98" />
                                        </filter>
                                    </defs>
                                    {/* Outer Theme Halo Outline */}
                                    <polygon
                                        points="38,3 684,3 644,61 6,61"
                                        fill="none"
                                        stroke={defaultBlueOrb.darkRing}
                                        strokeWidth="6.5"
                                        strokeLinejoin="round"
                                        filter="url(#hdrNeonGlow)"
                                    />
                                    {/* Main Jet-Navy Parallel-Slanted Bar with Razor-White/Theme Rim */}
                                    <polygon
                                        points="38,3 684,3 644,61 6,61"
                                        fill="url(#hdrFillGrad)"
                                        stroke="url(#hdrOuterStroke)"
                                        strokeWidth="2.8"
                                        strokeLinejoin="round"
                                    />
                                    {/* Top Glossy Specular Reflection Strip */}
                                    <polygon
                                        points="41,6 678,6 668,16 34,16"
                                        fill="#60a5fa"
                                        fillOpacity="0.18"
                                    />
                                </svg>

                                {/* Centered Editable Header Title matching Reference: "RLLT AND OEC" */}
                                <div className="relative z-10 flex-1 flex items-center justify-center min-w-0 pl-4 pr-2">
                                    {isEditingOrgName ? (
                                        <input
                                            ref={orgInputRef}
                                            type="text"
                                            value={organizationName}
                                            onChange={(e) => setOrganizationName(e.target.value)}
                                            onBlur={() => {
                                                setIsEditingOrgName(false);
                                                const trimmed = (organizationName || '').trim();
                                                const finalName = trimmed || 'RLLT AND OEC';
                                                setOrganizationName(finalName);
                                                try {
                                                    localStorage.setItem(`${storageKey}_header_title`, finalName);
                                                } catch (e) {}
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === 'Escape') {
                                                    e.currentTarget.blur();
                                                }
                                            }}
                                            placeholder="RLLT AND OEC"
                                            className="w-full max-w-[420px] text-center bg-[#041838]/95 text-white font-black italic text-xl sm:text-3xl tracking-wider px-3 py-1 rounded-lg border border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 shadow-inner"
                                            autoFocus
                                        />
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsEditingOrgName(true);
                                                setTimeout(() => {
                                                    if (orgInputRef.current) {
                                                        orgInputRef.current.focus();
                                                        orgInputRef.current.select();
                                                    }
                                                }, 0);
                                            }}
                                            title="Click to edit title"
                                            className="group flex items-baseline justify-center gap-2 sm:gap-2.5 text-center px-3 py-1 rounded-lg hover:bg-cyan-400/15 border border-transparent hover:border-cyan-400/40 transition-all cursor-pointer max-w-full truncate"
                                        >
                                            {(() => {
                                                const rawTitle = (organizationName || 'RLLT AND OEC').trim();
                                                const andMatch = rawTitle.match(/^(.*?)(\s+AND\s+)(.*)$/i);
                                                if (andMatch) {
                                                    return (
                                                        <span className="inline-flex items-baseline gap-2 sm:gap-2.5 truncate">
                                                            <span
                                                                className="text-2xl sm:text-[36px] font-black italic tracking-wider text-white leading-none"
                                                                style={{
                                                                    textShadow: '0 2px 12px rgba(0, 215, 255, 0.85), 0 0 2px #ffffff'
                                                                }}
                                                            >
                                                                {andMatch[1].trim()}
                                                            </span>
                                                            <span
                                                                className="text-base sm:text-[23px] font-black italic tracking-wide text-[#facc15] leading-none"
                                                                style={{
                                                                    textShadow: '0 0 10px rgba(250, 204, 21, 0.85)'
                                                                }}
                                                            >
                                                                {andMatch[2].trim().toUpperCase()}
                                                            </span>
                                                            <span
                                                                className="text-2xl sm:text-[36px] font-black italic tracking-wider text-white leading-none truncate"
                                                                style={{
                                                                    textShadow: '0 2px 12px rgba(0, 215, 255, 0.85), 0 0 2px #ffffff'
                                                                }}
                                                            >
                                                                {andMatch[3].trim()}
                                                            </span>
                                                        </span>
                                                    );
                                                }
                                                return (
                                                    <span
                                                        className="text-2xl sm:text-[36px] font-black italic tracking-wider text-white leading-none truncate"
                                                        style={{
                                                            textShadow: '0 2px 12px rgba(0, 215, 255, 0.85), 0 0 2px #ffffff'
                                                        }}
                                                    >
                                                        {rawTitle}
                                                    </span>
                                                );
                                            })()}
                                        </button>
                                    )}
                                </div>

                                {/* Right Side Vertical Divider + Partnership Two-Handshaking Symbol */}
                                <div
                                    className="relative z-10 flex items-center gap-3 sm:gap-4 pr-3 sm:pr-5 shrink-0"
                                    title="Partnership"
                                >
                                    <span className="h-7 w-[2.5px] bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.8)]"></span>
                                    <img
                                        src={handshakeIcon}
                                        alt="Handshake Symbol"
                                        className="h-9 sm:h-11 w-auto object-contain select-none shrink-0"
                                        style={{
                                            filter: `drop-shadow(0 0 8px rgba(${defaultBlueOrb.glowRgb}, 0.9))`
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Right Circular 3D Glowing Glass Orb Buttons: Menu, (D, N, A hidden in embeddedMode), Flip-Back i */}
                            <div className="flex items-center gap-2 shrink-0 relative pr-1">
                                {/* Hamburger Menu Button */}
                                <button
                                    type="button"
                                    onClick={() => setShowMenuDropdown((prev) => !prev)}
                                    title="Quick Menu"
                                    className="w-12 h-12 sm:w-[56px] sm:h-[56px] rounded-full bg-gradient-to-b from-[#174ea6] via-[#041230] to-[#00030c] border-[2.5px] border-[#80f8ff] text-white flex items-center justify-center shadow-[0_0_20px_rgba(0,225,255,0.95),inset_0_3px_6px_rgba(255,255,255,0.75)] hover:scale-105 transition-transform cursor-pointer"
                                >
                                    <i className="pi pi-bars text-lg sm:text-2xl font-black"></i>
                                </button>

                                {!embeddedMode && (
                                    <>
                                        {/* D Button (Cobalt-Cyan Glass Sphere) -> Redirect to SMT Page with respective books */}
                                        <button
                                            type="button"
                                            onClick={handleOpenSMT}
                                            title="Open SMT Page (Books)"
                                            className="w-12 h-12 sm:w-[56px] sm:h-[56px] rounded-full bg-gradient-to-b from-[#7dd3fc] via-[#0284c7] to-[#172554] border-[2.5px] border-[#bae6fd] text-white font-black italic text-xl sm:text-[26px] flex items-center justify-center shadow-[0_0_22px_rgba(0,195,255,1),inset_0_4px_7px_rgba(255,255,255,0.95)] hover:scale-105 transition-transform cursor-pointer"
                                        >
                                            D
                                        </button>

                                        {/* N Button (Hot-Magenta Glass Sphere) -> Redirect to Chart Students page */}
                                        <button
                                            type="button"
                                            onClick={handleOpenChartStudents}
                                            title="Open Chart Students (Bulk & Individual Done)"
                                            className="w-12 h-12 sm:w-[56px] sm:h-[56px] rounded-full bg-gradient-to-b from-[#fbcfe8] via-[#d946ef] to-[#4a044e] border-[2.5px] border-[#f5d0fe] text-white font-black italic text-xl sm:text-[26px] flex items-center justify-center shadow-[0_0_22px_rgba(232,121,249,1),inset_0_4px_7px_rgba(255,255,255,0.95)] hover:scale-105 transition-transform cursor-pointer"
                                        >
                                            N
                                        </button>

                                        {/* A Button (Neon-Green Glass Sphere) -> Redirect to TTomT Player with respective audios */}
                                        <button
                                            type="button"
                                            onClick={handleOpenTTomT}
                                            title="Open TTomT Player (Audios)"
                                            className="w-12 h-12 sm:w-[56px] sm:h-[56px] rounded-full bg-gradient-to-b from-[#bbf7d0] via-[#16a34a] to-[#052e16] border-[2.5px] border-[#dcfce7] text-white font-black italic text-xl sm:text-[26px] flex items-center justify-center shadow-[0_0_22px_rgba(74,222,128,1),inset_0_4px_7px_rgba(255,255,255,0.95)] hover:scale-105 transition-transform cursor-pointer"
                                        >
                                            A
                                        </button>
                                    </>
                                )}

                                {/* Flip Back 'i' Button (shown when embedded on SHEMA 3D back face) */}
                                {onFlipBack && (
                                    <button
                                        type="button"
                                        onClick={onFlipBack}
                                        title="Flip back to Front View"
                                        className="w-12 h-12 sm:w-[56px] sm:h-[56px] rounded-full bg-gradient-to-b from-[#174ea6] via-[#041230] to-[#00030c] border-[2.5px] border-[#80f8ff] text-cyan-200 flex items-center justify-center shadow-[0_0_20px_rgba(0,225,255,0.95),inset_0_3px_6px_rgba(255,255,255,0.75)] hover:scale-105 transition-transform cursor-pointer"
                                    >
                                        <i className="pi pi-info-circle text-xl sm:text-2xl font-black"></i>
                                    </button>
                                )}

                                {/* Dropdown Menu from Hamburger Button */}
                                {showMenuDropdown && (
                                    <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-[#041838] border-2 border-[#00d2ff] shadow-2xl z-50 py-1.5 text-xs sm:text-sm font-bold text-white">
                                        {consoleViewMode !== 'calendar' && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowMenuDropdown(false);
                                                    setConsoleViewMode('calendar');
                                                }}
                                                className="w-full px-4 py-2 text-left hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer"
                                            >
                                                <i className="pi pi-calendar text-cyan-300"></i>
                                                <span>Calendar View</span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowMenuDropdown(false);
                                                setConsoleViewMode('list');
                                            }}
                                            className={`w-full px-4 py-2 text-left hover:bg-cyan-500/20 flex items-center justify-between gap-2.5 cursor-pointer ${
                                                consoleViewMode === 'list' ? 'bg-cyan-500/20 text-cyan-200' : ''
                                            }`}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <i className="pi pi-list text-cyan-300"></i>
                                                <span>List View</span>
                                            </span>
                                            {consoleViewMode === 'list' && <i className="pi pi-check text-xs text-cyan-300"></i>}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowMenuDropdown(false);
                                                setConsoleViewMode('seminar');
                                            }}
                                            className={`w-full px-4 py-2 text-left hover:bg-cyan-500/20 flex items-center justify-between gap-2.5 cursor-pointer ${
                                                consoleViewMode === 'seminar' ? 'bg-cyan-500/20 text-amber-200' : ''
                                            }`}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <i className="pi pi-calendar-plus text-amber-300"></i>
                                                <span>Seminar</span>
                                            </span>
                                            {consoleViewMode === 'seminar' && <i className="pi pi-check text-xs text-amber-300"></i>}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowMenuDropdown(false);
                                                if (plan) {
                                                    navigate(`${baseRoute}/reading-plan/view`, {
                                                        state: {
                                                            readingPlanId: plan.id,
                                                            preselect: {
                                                                module: plan.mdl,
                                                                facet: plan.fct,
                                                                phase: plan.phs
                                                            },
                                                            autoPrint: true
                                                        }
                                                    });
                                                }
                                            }}
                                            className="w-full px-4 py-2 text-left hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer"
                                        >
                                            <i className="pi pi-print text-cyan-300"></i>
                                            <span>Print A4</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowMenuDropdown(false);
                                                if (plan) {
                                                    navigate(`${baseRoute}/reading-plan/view`, {
                                                        state: {
                                                            readingPlanId: plan.id,
                                                            preselect: {
                                                                module: plan.mdl,
                                                                facet: plan.fct,
                                                                phase: plan.phs
                                                            },
                                                            openPrintSize: 'a5'
                                                        }
                                                    });
                                                }
                                            }}
                                            className="w-full px-4 py-2 text-left hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer"
                                        >
                                            <i className="pi pi-print text-emerald-300"></i>
                                            <span>Print A5</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Info Banner when D, N, or A is active */}
                        {(activeInfoModal || selectedMode === "God's Promise") && (
                            <div className="relative z-20 mb-2.5 px-4 py-2 rounded-xl bg-[#041d48]/95 border border-cyan-400 text-white flex items-center justify-between gap-3 shadow-lg">
                                {activeInfoModal === 'D' && (
                                    <div className="text-xs sm:text-sm font-bold">
                                        <span className="text-cyan-300 font-black uppercase mr-2">Chart Summary:</span>
                                        {plan?.chartName} • Day {selectedDayNum} of {totalDays} • {activeDayObj.chap} Chapters • {activeDayObj.verse} Verses
                                    </div>
                                )}
                                {(activeInfoModal === 'N' || (!activeInfoModal && selectedMode === "God's Promise")) && (
                                    <div className="text-xs sm:text-sm font-bold">
                                        <span className="text-pink-300 font-black uppercase mr-2">
                                            Week {activeDayObj.weekNumber} God&apos;s Promise:
                                        </span>
                                        {activeDayObj.promiseInput}
                                    </div>
                                )}
                                {activeInfoModal === 'A' && (
                                    <div className="text-xs sm:text-sm font-bold flex flex-wrap items-center gap-3">
                                        <span>
                                            <span className="text-green-300 font-black uppercase mr-2">Reading Time (ART):</span>
                                            Day {selectedDayNum} ART: <strong>{activeDayObj.art}</strong>
                                            {plan?.grandTotalArtHrMins ? ` • Total Plan ART: ${plan.grandTotalArtHrMins}` : ''}
                                        </span>
                                    </div>
                                )}
                                {activeInfoModal === 'SEMINAR' && (
                                    <div className="text-xs sm:text-sm font-bold flex flex-wrap items-center gap-2">
                                        <span className="text-amber-300 font-black uppercase mr-1">Seminar:</span>
                                        <span>
                                            {plan?.chartName} • {totalDays} Days • {plan?.grandTotalChapters || 0} Chapters • {plan?.grandTotalVerses || 0} Verses • Total ART: <strong>{plan?.grandTotalArtHrMins || activeDayObj.art}</strong>
                                        </span>
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveInfoModal(null);
                                        if (selectedMode === "God's Promise") setSelectedMode('Daily ISI');
                                    }}
                                    className="text-cyan-300 hover:text-white cursor-pointer"
                                >
                                    <i className="pi pi-times text-xs"></i>
                                </button>
                            </div>
                        )}

                        {/* ==================== MAIN BODY: LEFT PILLAR + INNER ICE-BLUE SCREEN WINDOW ==================== */}
                        <div className="relative z-10 flex flex-col lg:flex-row items-stretch gap-2.5">
                            {/* 1. LEFT VERTICAL PILLAR (Team / Week + Diagonal Neon Slash + 7 Interactive ISI Color Balls) */}
                            <div className="lg:w-[68px] shrink-0 rounded-[24px] rllt-pillar-box px-2 py-2.5 flex lg:flex-col items-center justify-between lg:justify-start gap-2 relative overflow-hidden">
                                {/* Team / Week Rotated Label (Compact Height + Forward Slash Visually) */}
                                <div
                                    onClick={handleNextDay}
                                    title={`${activeDayObj.teamLabel || `TEAM / WEEK - ${activeDayObj.weekNumber}`}`}
                                    className="shrink-0 flex items-center justify-center cursor-pointer py-1 lg:py-2"
                                >
                                    <span
                                        className="text-white font-black text-xs sm:text-[15px] tracking-wider whitespace-nowrap lg:[writing-mode:vertical-rl] lg:rotate-180"
                                        style={{ textShadow: `0 0 10px ${defaultBlueOrb.midNeon}` }}
                                    >
                                        Team <span className="hidden lg:inline">\</span><span className="lg:hidden">/</span> Week
                                    </span>
                                </div>

                                {/* Bright Diagonal Neon Slash */}
                                <div
                                    className="shrink-0 hidden lg:block w-14 h-[3px] -rotate-[32deg] my-0.5"
                                    style={{
                                        background: `linear-gradient(90deg, ${defaultBlueOrb.midNeon} 0%, #ffffff 50%, ${defaultBlueOrb.midNeon} 100%)`,
                                        boxShadow: `0 0 12px ${defaultBlueOrb.midNeon}, 0 0 4px #ffffff`
                                    }}
                                ></div>

                                {/* 7 Large 3D Glowing ISI Color Theme Balls Covering Full Remaining Vertical Space */}
                                <div className="flex-1 w-full flex lg:flex-col items-center justify-evenly lg:justify-between gap-2 lg:gap-1 py-1 lg:py-1.5">
                                    {TRANSFORMATION_ORBS.map((orb, idx) => {
                                        const isActive = activeOrbIdx === idx;
                                        return (
                                            <button
                                                key={orb.color}
                                                type="button"
                                                onClick={() => setActiveOrbIdx(idx)}
                                                title={`Day & Calendar Date Highlight Color: ${orb.label}`}
                                                className={`w-8 h-8 sm:w-[40px] sm:h-[40px] rounded-full transition-all duration-200 cursor-pointer border-2 shrink-0 ${
                                                    isActive
                                                        ? 'scale-110 border-white ring-2 ring-white/85 z-10'
                                                        : 'border-white/55 opacity-95 hover:scale-105 hover:border-white'
                                                }`}
                                                style={{
                                                    background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.85) 0%, ${orb.color} 32%, ${orb.color} 72%, ${orb.darkRing} 100%)`,
                                                    boxShadow: isActive
                                                        ? `0 0 18px ${orb.color}, 0 0 8px #ffffff, inset 0 2px 5px rgba(255,255,255,0.9)`
                                                        : `0 0 12px ${orb.color}, inset 0 2px 5px rgba(255,255,255,0.75)`
                                                }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 2. INNER ICE-BLUE SCREEN CAVITY (Calendar + Hexagonal Clock + ART Tab + Schedule Card + DONE + Right MDL Pillar) */}
                            <div
                                className={`flex-1 rounded-[24px] rllt-ice-window relative ${
                                    consoleViewMode === 'seminar' ? 'p-0 overflow-hidden' : 'p-2.5 sm:p-3 overflow-visible'
                                }`}
                            >
                                {/* Diagonal Chrome Reflection Streaks on the Ice-Blue Window */}
                                {consoleViewMode !== 'seminar' && (
                                    <div
                                        className="pointer-events-none absolute inset-0 rounded-[22px] opacity-40"
                                        style={{
                                            background:
                                                'linear-gradient(122deg, transparent 10%, rgba(255,255,255,0.85) 22%, transparent 32%, transparent 52%, rgba(255,255,255,0.65) 62%, transparent 72%)'
                                        }}
                                    />
                                )}

                                {consoleViewMode === 'seminar' ? (
                                    /* ==================== ONE DAY SEMINAR VIEW (Golden Date Medallion + Scenic Sky/Lake + Morning/Evening Cards) ==================== */
                                    <div className="relative z-10 flex flex-col justify-between gap-3 h-full rounded-[22px] overflow-hidden p-3 sm:p-4">
                                        {/* Attached Scenic Sky, Trees & Lake Background Image */}
                                        <img
                                            src={seminarLakeBg}
                                            alt=""
                                            aria-hidden="true"
                                            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center z-0"
                                        />

                                        {/* UPPER 3-COLUMN LAYOUT: Morning Card (Left) + Dynamic-Color Round Date Medallion (Center) + Evening Card (Right) */}
                                        <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4 pt-1">
                                            {/* LEFT CARD: MORNING */}
                                            <div
                                                className="h-[305px] sm:h-[340px] rounded-[22px] bg-white/95 border-[3px] flex flex-col overflow-hidden transition-all duration-300"
                                                style={{
                                                    borderColor: defaultBlueOrb.brightRim,
                                                    boxShadow: `0 6px 22px rgba(2,44,110,0.42), 0 0 16px rgba(${defaultBlueOrb.glowRgb}, 0.8)`
                                                }}
                                            >
                                                {/* Glossy Ice-Blue Morning Header */}
                                                <div className="h-[54px] sm:h-[60px] bg-gradient-to-b from-[#ffffff] via-[#bae6fd] to-[#7dd3fc] border-b-2 border-[#38bdf8] px-3 flex items-center justify-center gap-2.5 shrink-0 shadow-sm">
                                                    <svg className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_0_6px_rgba(245,158,11,0.85)]" viewBox="0 0 48 48">
                                                        <g stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round">
                                                            {Array.from({ length: 12 }, (_, i) => (
                                                                <line
                                                                    key={i}
                                                                    x1="24"
                                                                    y1="3"
                                                                    x2="24"
                                                                    y2="9"
                                                                    transform={`rotate(${i * 30} 24 24)`}
                                                                />
                                                            ))}
                                                        </g>
                                                        <circle cx="24" cy="24" r="11" fill="#fde047" stroke="#f59e0b" strokeWidth="2.5" />
                                                        <circle cx="21" cy="21" r="4" fill="#fef9c3" opacity="0.85" />
                                                    </svg>
                                                    <span className="text-xl sm:text-[26px] font-black text-[#091b7a] tracking-tight">
                                                        Morning
                                                    </span>
                                                </div>

                                                {/* Scrollable Morning Reading List */}
                                                <div className="flex-1 p-2.5 flex flex-col gap-1.5 overflow-y-auto bg-gradient-to-b from-[#ffffff] to-[#f0f9ff]">
                                                    {morningItems.length > 0 ? (
                                                        morningItems.map((item, idx) => (
                                                            <div
                                                                key={`ods_m_${idx}`}
                                                                className="min-h-[38px] rounded-xl bg-gradient-to-r from-[#ecfdf5] to-[#e0f2fe] border border-[#38bdf8] px-2 py-1.5 flex items-center justify-between gap-2 shadow-sm shrink-0"
                                                            >
                                                                <span className="w-7 h-7 rounded-full rllt-day-pill border border-[#0284c7] text-[#041d4a] font-black text-xs sm:text-sm flex items-center justify-center shrink-0">
                                                                    {idx + 1}
                                                                </span>
                                                                <span
                                                                    title={item.book}
                                                                    className="flex-1 font-black text-xs sm:text-sm text-[#041d4a] tracking-tight truncate"
                                                                >
                                                                    {item.book}
                                                                </span>
                                                                {item.time && (
                                                                    <span className="px-2 py-0.5 rounded bg-[#041d4a] text-cyan-200 font-black text-[11px] shrink-0">
                                                                        {item.time}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="flex-1 flex items-center justify-center text-sm font-bold text-[#041d4a]/55">
                                                            No Morning Readings
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* CENTER MEDALLION: DYNAMIC COLOR RING DATE CIRCLE WITH < AND > ARROWS */}
                                            <div className="relative flex items-center justify-center py-2 px-5 sm:px-6 shrink-0">
                                                {/* Left Backward Arrow (<) */}
                                                <button
                                                    type="button"
                                                    onClick={handlePrevDay}
                                                    title="Previous Day"
                                                    className="absolute left-0 sm:left-1 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[3px] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer"
                                                    style={{
                                                        background: `linear-gradient(180deg, ${defaultBlueOrb.brightRim} 0%, ${defaultBlueOrb.midNeon} 48%, ${defaultBlueOrb.darkRing} 100%)`,
                                                        borderColor: defaultBlueOrb.paleEdge,
                                                        boxShadow: `0 0 16px rgba(${defaultBlueOrb.glowRgb}, 0.95), inset 0 2px 4px rgba(255,255,255,0.8)`
                                                    }}
                                                >
                                                    <i className="pi pi-chevron-left text-lg sm:text-xl font-black drop-shadow"></i>
                                                </button>

                                                {/* Glowing 3D Ring (Changes Color with Selected Color Ball) */}
                                                <div
                                                    className="w-[235px] h-[235px] sm:w-[272px] sm:h-[272px] rounded-full p-[8px] sm:p-[9px] relative transition-all duration-300"
                                                    style={{
                                                        background: `linear-gradient(135deg, #ffffff 0%, ${activeOrb.paleEdge} 20%, ${activeOrb.midNeon} 52%, ${activeOrb.darkRing} 78%, ${activeOrb.brightRim} 100%)`,
                                                        boxShadow: `0 0 34px rgba(${activeOrb.glowRgb}, 0.95), 0 0 12px rgba(255, 255, 255, 0.95), 0 8px 22px rgba(3, 25, 72, 0.45)`
                                                    }}
                                                >
                                                    {/* Inner Radiant Disc (Tinted with Selected Color Ball) */}
                                                    <div
                                                        className="w-full h-full rounded-full flex flex-col items-center justify-between py-2 sm:py-2.5 px-4 relative transition-all duration-300"
                                                        style={{
                                                            background: `radial-gradient(circle at 50% 45%, #ffffff 0%, ${activeOrb.lightBg} 46%, ${activeOrb.softBg} 80%, ${activeOrb.brightRim} 100%)`,
                                                            boxShadow: `inset 0 0 18px rgba(${activeOrb.glowRgb}, 0.48)`
                                                        }}
                                                    >
                                                        {/* Top Glossy Weekday Pill (e.g., Monday) — Changes Color with Selected Ball */}
                                                        <div
                                                            className="-mt-4 sm:-mt-5 px-6 py-1 rounded-full border-2 transition-all duration-300"
                                                            style={{
                                                                background: `linear-gradient(180deg, ${activeOrb.brightRim} 0%, ${activeOrb.midNeon} 52%, ${activeOrb.darkRing} 100%)`,
                                                                borderColor: activeOrb.paleEdge,
                                                                boxShadow: `0 4px 12px rgba(${activeOrb.outerRgb}, 0.55), inset 0 1.5px 3px rgba(255,255,255,0.75)`
                                                            }}
                                                        >
                                                            <span
                                                                className="text-lg sm:text-2xl font-black tracking-wide leading-none transition-colors duration-300"
                                                                style={{
                                                                    color: activeOrb.pillTextColor,
                                                                    textShadow:
                                                                        activeOrb.pillTextColor === '#ffffff'
                                                                            ? '0 1px 4px rgba(0,0,0,0.45)'
                                                                            : '0 1px 2px rgba(255,255,255,0.65)'
                                                                }}
                                                            >
                                                                {FULL_WEEKDAY_NAMES[activeCalendarDate.getDay()]}
                                                            </span>
                                                        </div>

                                                        {/* Big Center Date Number (e.g., 18) & Month Year */}
                                                        <div className="flex flex-col items-center -my-1">
                                                            <span
                                                                className="text-6xl sm:text-[72px] font-black leading-[0.92] tracking-tight transition-colors duration-300"
                                                                style={{
                                                                    color: activeOrb.textColor,
                                                                    textShadow: '0 2px 6px rgba(255,255,255,0.9)'
                                                                }}
                                                            >
                                                                {activeCalendarDate.getDate()}
                                                            </span>
                                                            <span
                                                                className="text-lg sm:text-2xl font-black tracking-tight mt-1 leading-none whitespace-nowrap transition-colors duration-300"
                                                                style={{ color: activeOrb.textColor }}
                                                            >
                                                                {TITLE_MONTH_NAMES[activeCalendarDate.getMonth()]} {activeCalendarDate.getFullYear()}
                                                            </span>
                                                        </div>

                                                        {/* Day Label matching Weekday & Month Year Size */}
                                                        <span
                                                            className="text-lg sm:text-2xl font-black tracking-wide leading-none transition-colors duration-300"
                                                            style={{
                                                                color: activeOrb.textColor,
                                                                textShadow: '0 1px 4px rgba(255,255,255,0.85)'
                                                            }}
                                                        >
                                                            Day {selectedDayNum}
                                                        </span>

                                                        {/* Open Bible Icon at Bottom of Medallion */}
                                                        <svg className="w-16 h-10 sm:w-20 sm:h-11 -mb-1 drop-shadow-[0_3px_4px_rgba(0,0,0,0.35)]" viewBox="0 0 96 54">
                                                            {/* Dark Cover Base */}
                                                            <path d="M 6,46 L 48,49 L 90,46 L 84,12 L 48,16 L 12,12 Z" fill="#3b2314" stroke={activeOrb.midNeon} strokeWidth="1.5" />
                                                            {/* Left Open Page */}
                                                            <path d="M 11,42 Q 30,38 48,45 L 48,13 Q 30,6 15,10 Z" fill="#fffbeb" stroke="#d97706" strokeWidth="1.2" />
                                                            {/* Right Open Page */}
                                                            <path d="M 85,42 Q 66,38 48,45 L 48,13 Q 66,6 81,10 Z" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
                                                            {/* Subtle Text Lines on Pages */}
                                                            <g stroke="#92400e" strokeOpacity="0.45" strokeWidth="1.2">
                                                                <line x1="18" y1="16" x2="42" y2="18" />
                                                                <line x1="17" y1="22" x2="42" y2="24" />
                                                                <line x1="16" y1="28" x2="42" y2="30" />
                                                                <line x1="15" y1="34" x2="42" y2="36" />
                                                                <line x1="54" y1="18" x2="78" y2="16" />
                                                                <line x1="54" y1="24" x2="79" y2="22" />
                                                                <line x1="54" y1="30" x2="80" y2="28" />
                                                                <line x1="54" y1="36" x2="81" y2="34" />
                                                            </g>
                                                            {/* Center Spine */}
                                                            <line x1="48" y1="13" x2="48" y2="46" stroke="#b45309" strokeWidth="2" />
                                                        </svg>
                                                    </div>
                                                </div>

                                                {/* Right Forward Arrow (>) */}
                                                <button
                                                    type="button"
                                                    onClick={handleNextDay}
                                                    title="Next Day"
                                                    className="absolute right-0 sm:right-1 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[3px] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer"
                                                    style={{
                                                        background: `linear-gradient(180deg, ${defaultBlueOrb.brightRim} 0%, ${defaultBlueOrb.midNeon} 48%, ${defaultBlueOrb.darkRing} 100%)`,
                                                        borderColor: defaultBlueOrb.paleEdge,
                                                        boxShadow: `0 0 16px rgba(${defaultBlueOrb.glowRgb}, 0.95), inset 0 2px 4px rgba(255,255,255,0.8)`
                                                    }}
                                                >
                                                    <i className="pi pi-chevron-right text-lg sm:text-xl font-black drop-shadow"></i>
                                                </button>
                                            </div>

                                            {/* RIGHT CARD: EVENING */}
                                            <div
                                                className="h-[305px] sm:h-[340px] rounded-[22px] bg-white/95 border-[3px] flex flex-col overflow-hidden transition-all duration-300"
                                                style={{
                                                    borderColor: defaultBlueOrb.brightRim,
                                                    boxShadow: `0 6px 22px rgba(2,44,110,0.42), 0 0 16px rgba(${defaultBlueOrb.glowRgb}, 0.8)`
                                                }}
                                            >
                                                {/* Glossy Soft-Lavender Evening Header */}
                                                <div className="h-[54px] sm:h-[60px] bg-gradient-to-b from-[#faf5ff] via-[#e9d5ff] to-[#d8b4fe] border-b-2 border-[#c084fc] px-3 flex items-center justify-center gap-2.5 shrink-0 shadow-sm">
                                                    <svg className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 drop-shadow-[0_0_6px_rgba(99,102,241,0.5)]" viewBox="0 0 48 48">
                                                        <path
                                                            d="M 28,8 A 16,16 0 1,0 40,32 A 13,13 0 1,1 28,8 Z"
                                                            fill="#1e1b8a"
                                                        />
                                                        <polygon points="33,12 34.2,15 37.5,15.2 35,17.2 35.8,20.3 33,18.6 30.2,20.3 31,17.2 28.5,15.2 31.8,15" fill="#1e1b8a" />
                                                        <polygon points="40,21 40.8,23 43,23.2 41.3,24.5 41.9,26.6 40,25.4 38.1,26.6 38.7,24.5 37,23.2 39.2,23" fill="#1e1b8a" />
                                                        <polygon points="30,24 30.7,25.7 32.5,25.9 31.1,27 31.6,28.8 30,27.8 28.4,28.8 28.9,27 27.5,25.9 29.3,25.7" fill="#1e1b8a" />
                                                    </svg>
                                                    <span className="text-xl sm:text-[26px] font-black text-[#1e1b4b] tracking-tight">
                                                        Evening
                                                    </span>
                                                </div>

                                                {/* Scrollable Evening Reading List */}
                                                <div className="flex-1 p-2.5 flex flex-col gap-1.5 overflow-y-auto bg-gradient-to-b from-[#ffffff] to-[#faf5ff]">
                                                    {eveningItems.length > 0 ? (
                                                        eveningItems.map((item, idx) => (
                                                            <div
                                                                key={`ods_e_${idx}`}
                                                                className="min-h-[38px] rounded-xl bg-gradient-to-r from-[#f3e8ff] to-[#fae8ff] border border-[#c084fc] px-2 py-1.5 flex items-center justify-between gap-2 shadow-sm shrink-0"
                                                            >
                                                                <span className="w-7 h-7 rounded-full rllt-day-pill border border-[#7c3aed] text-[#1e1b4b] font-black text-xs sm:text-sm flex items-center justify-center shrink-0">
                                                                    {idx + 1}
                                                                </span>
                                                                <span
                                                                    title={item.book}
                                                                    className="flex-1 font-black text-xs sm:text-sm text-[#1e1b4b] tracking-tight truncate"
                                                                >
                                                                    {item.book}
                                                                </span>
                                                                {item.time && (
                                                                    <span className="px-2 py-0.5 rounded bg-[#1e1b4b] text-pink-200 font-black text-[11px] shrink-0">
                                                                        {item.time}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="flex-1 flex items-center justify-center text-sm font-bold text-[#1e1b4b]/55">
                                                            No Evening Readings
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* BOTTOM ROW: Pointed Hexagonal Digital Clock + Double-Ringed DONE Button */}
                                        <div className="relative z-10 flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
                                            {/* Bottom-Left Hexagonal Digital Clock */}
                                            <div className="flex-[1.55] h-[78px] sm:h-[86px] relative flex items-center justify-between px-9 sm:px-12">
                                                <svg
                                                    className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                                                    viewBox="0 0 560 90"
                                                    preserveAspectRatio="none"
                                                >
                                                    <defs>
                                                        <linearGradient id="clkFillGradSem" x1="0%" y1="0%" x2="0%" y2="100%">
                                                            <stop offset="0%" stopColor="#082e75" />
                                                            <stop offset="28%" stopColor="#020b24" />
                                                            <stop offset="70%" stopColor="#00030c" />
                                                            <stop offset="100%" stopColor="#020d29" />
                                                        </linearGradient>
                                                        <linearGradient id="clkOuterStrokeSem" x1="0%" y1="0%" x2="100%" y2="0%">
                                                            <stop offset="0%" stopColor="#ffffff" />
                                                            <stop offset="18%" stopColor={defaultBlueOrb.midNeon} />
                                                            <stop offset="50%" stopColor={defaultBlueOrb.brightRim} />
                                                            <stop offset="82%" stopColor={defaultBlueOrb.midNeon} />
                                                            <stop offset="100%" stopColor="#ffffff" />
                                                        </linearGradient>
                                                        <filter id="clkGlowSem" x="-8%" y="-25%" width="116%" height="150%">
                                                            <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={defaultBlueOrb.midNeon} floodOpacity="0.98" />
                                                        </filter>
                                                    </defs>
                                                    <polygon
                                                        points="38,4 522,4 556,45 522,86 38,86 4,45"
                                                        fill="none"
                                                        stroke={defaultBlueOrb.darkRing}
                                                        strokeWidth="8"
                                                        strokeLinejoin="round"
                                                        filter="url(#clkGlowSem)"
                                                    />
                                                    <polygon
                                                        points="38,4 522,4 556,45 522,86 38,86 4,45"
                                                        fill="#04194a"
                                                        stroke="url(#clkOuterStrokeSem)"
                                                        strokeWidth="3"
                                                        strokeLinejoin="round"
                                                    />
                                                    <polygon
                                                        points="42,10 518,10 546,45 518,80 42,80 14,45"
                                                        fill="url(#clkFillGradSem)"
                                                        stroke={defaultBlueOrb.brightRim}
                                                        strokeWidth="2"
                                                        strokeLinejoin="round"
                                                    />
                                                </svg>

                                                <div className="relative z-10 w-13 h-13 sm:w-[56px] sm:h-[56px] rounded-full bg-[#000614] rllt-clock-dial flex items-center justify-center shrink-0">
                                                    {Array.from({ length: 12 }, (_, i) => (
                                                        <span
                                                            key={i}
                                                            className="absolute w-[1.5px] h-1.5 bg-cyan-200/90"
                                                            style={{
                                                                transform: `rotate(${i * 30}deg) translateY(-21px)`
                                                            }}
                                                        />
                                                    ))}
                                                    <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#00ffff] z-10"></div>
                                                    <div className="absolute w-[2.5px] h-4 bg-white top-3 left-1/2 -translate-x-1/2 origin-bottom rounded shadow-[0_0_8px_#00ffff]"></div>
                                                    <div className="absolute w-4 h-[2.5px] bg-cyan-100 top-1/2 left-1/2 origin-left rotate-[22deg] rounded shadow-[0_0_8px_#00ffff]"></div>
                                                </div>

                                                <div className="relative z-10 flex-1 flex items-baseline justify-center gap-2 sm:gap-2.5">
                                                    <span
                                                        className="rllt-digital-clock text-xl sm:text-[32px] font-black text-white tracking-wider leading-none"
                                                        style={{
                                                            textShadow:
                                                                '0 0 8px #ffffff, 0 0 18px #00d9ff, 0 0 28px #0055ff'
                                                        }}
                                                    >
                                                        {clockParts.timeStr}
                                                    </span>
                                                    <span
                                                        className="text-sm sm:text-[19px] font-black text-[#00ffd5] uppercase tracking-wider"
                                                        style={{
                                                            textShadow: '0 0 14px rgba(0, 255, 213, 0.95)'
                                                        }}
                                                    >
                                                        {clockParts.ampm}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Bottom-Right Double-Ringed DONE Button */}
                                            <button
                                                type="button"
                                                onClick={toggleDayDone}
                                                className="flex-1 h-[78px] sm:h-[86px] rounded-full p-[4px] rllt-done-outer transition-all cursor-pointer hover:scale-[1.02] active:scale-95 relative"
                                            >
                                                <div
                                                    className={`w-full h-full rounded-full px-5 flex items-center justify-center gap-3.5 ${
                                                        isCurrentDayDone
                                                            ? 'bg-gradient-to-b from-[#16a34a] via-[#15803d] to-[#052e16] border-2 border-[#86efac]'
                                                            : 'rllt-done-inner'
                                                    }`}
                                                >
                                                    <span
                                                        className="text-2xl sm:text-[30px] font-black tracking-wider text-white uppercase"
                                                        style={{
                                                            textShadow: '0 2px 12px rgba(0, 215, 255, 0.95), 0 0 2px #ffffff'
                                                        }}
                                                    >
                                                        DONE
                                                    </span>
                                                    <div
                                                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-[0_0_14px_rgba(255,255,255,0.9)] ${
                                                            isCurrentDayDone
                                                                ? 'bg-white text-emerald-700'
                                                                : 'bg-gradient-to-b from-white to-[#dbeafe] text-[#021238]'
                                                        }`}
                                                    >
                                                        <i className="pi pi-check text-xl sm:text-2xl font-black"></i>
                                                    </div>
                                                </div>
                                            </button>
                                        </div>
                                    </div>
                                ) : consoleViewMode === 'list' ? (
                                    /* ==================== LIST VIEW & ONE DAY SEMINAR MODE (Side-by-Side Morning & Evening Panels) ==================== */
                                    <div className="relative z-10 flex flex-col gap-2.5 h-full">
                                        {/* TOP ROW: Date + Day/Seminar Banner on Left + Slanted ART Panel on Right */}
                                        <div className="flex flex-col lg:flex-row items-stretch gap-2.5">
                                            {/* Date & Day/Seminar Glossy Capsule */}
                                            <div
                                                className="flex-[1.55] min-h-[62px] sm:min-h-[68px] rounded-full rllt-day-pill-themed border-[2.5px] px-3 sm:px-5 flex items-center justify-between gap-2 transition-all duration-300"
                                                style={{
                                                    borderColor: activeOrb.midNeon,
                                                    boxShadow: `0 0 18px rgba(${activeOrb.glowRgb}, 0.75)`
                                                }}
                                            >
                                                {/* Backward Arrow (<) in List View */}
                                                {consoleViewMode === 'list' ? (
                                                    <button
                                                        type="button"
                                                        onClick={handlePrevDay}
                                                        title="Previous Day"
                                                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0B2149]/10 hover:bg-[#0B2149]/20 active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-sm"
                                                        style={{ color: activeOrb.textColor }}
                                                    >
                                                        <i className="pi pi-chevron-left text-base sm:text-xl font-black"></i>
                                                    </button>
                                                ) : (
                                                    <span className="w-4 shrink-0 hidden sm:block" />
                                                )}

                                                {/* Center: Calendar Icon + Date + Day Badge + Weekday Pill */}
                                                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3.5 min-w-0 flex-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setConsoleViewMode('calendar')}
                                                        title="Switch back to Calendar View"
                                                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-inner"
                                                        style={{
                                                            backgroundColor: activeOrb.softBg,
                                                            borderColor: activeOrb.midNeon,
                                                            color: activeOrb.textColor
                                                        }}
                                                    >
                                                        <i className="pi pi-calendar text-lg sm:text-xl font-black"></i>
                                                    </button>

                                                    <div className="flex items-baseline gap-2 sm:gap-2.5">
                                                        <span
                                                            className="text-lg sm:text-[26px] font-black tracking-tight whitespace-nowrap leading-none transition-colors duration-300"
                                                            style={{ color: activeOrb.textColor }}
                                                        >
                                                            {SHORT_MONTH_NAMES[activeCalendarDate.getMonth()]} {activeCalendarDate.getDate()}, {activeCalendarDate.getFullYear()}
                                                        </span>
                                                        <span
                                                            className="text-xs sm:text-sm font-black px-2.5 py-0.5 rounded-full border whitespace-nowrap transition-all duration-300"
                                                            style={{
                                                                backgroundColor: activeOrb.softBg,
                                                                borderColor: activeOrb.midNeon,
                                                                color: activeOrb.textColor
                                                            }}
                                                        >
                                                            Day {selectedDayNum}
                                                        </span>
                                                    </div>

                                                    {/* Dark Glossy Weekday Pill (e.g. SUN, SAT) — Changes Border/Glow with Selected Color Ball */}
                                                    <span
                                                        className="px-3.5 sm:px-4 py-1 rounded-full border-2 font-black text-sm sm:text-xl tracking-wider uppercase leading-none transition-all duration-300"
                                                        style={{
                                                            background: `linear-gradient(180deg, ${activeOrb.darkRing} 0%, #04173d 55%, #01081a 100%)`,
                                                            borderColor: activeOrb.brightRim,
                                                            color: activeOrb.paleEdge,
                                                            boxShadow: `0 0 12px rgba(${activeOrb.glowRgb}, 0.85)`,
                                                            textShadow: `0 0 10px rgba(${activeOrb.glowRgb}, 0.95)`
                                                        }}
                                                    >
                                                        {WEEKDAY_LABELS[(consoleViewMode === 'seminar' ? startDate : activeCalendarDate).getDay()]}
                                                    </span>
                                                </div>

                                                {/* Forward Arrow (>) in List View */}
                                                {consoleViewMode === 'list' ? (
                                                    <button
                                                        type="button"
                                                        onClick={handleNextDay}
                                                        title="Next Day"
                                                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0B2149]/10 hover:bg-[#0B2149]/20 active:scale-95 text-[#041d4a] flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-sm"
                                                    >
                                                        <i className="pi pi-chevron-right text-base sm:text-xl font-black"></i>
                                                    </button>
                                                ) : (
                                                    <span className="w-4 shrink-0 hidden sm:block" />
                                                )}
                                            </div>

                                            {/* Top-Right Slanted-Left ART Panel (Total Chart ART — Red #FE0005 Text Only) */}
                                            <div className="lg:w-[320px] shrink-0 h-[66px] sm:h-[70px] relative flex flex-col items-center justify-center px-8">
                                                <svg
                                                    className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                                                    viewBox="0 0 400 74"
                                                    preserveAspectRatio="none"
                                                >
                                                    <defs>
                                                        <linearGradient id="artFillGradList" x1="0%" y1="0%" x2="0%" y2="100%">
                                                            <stop offset="0%" stopColor="#0f49a6" />
                                                            <stop offset="32%" stopColor="#031438" />
                                                            <stop offset="70%" stopColor="#00040f" />
                                                            <stop offset="100%" stopColor="#020d26" />
                                                        </linearGradient>
                                                        <linearGradient id="artStrokeGradList" x1="0%" y1="0%" x2="100%" y2="0%">
                                                            <stop offset="0%" stopColor="#ffffff" />
                                                            <stop offset="24%" stopColor={defaultBlueOrb.midNeon} />
                                                            <stop offset="60%" stopColor={defaultBlueOrb.brightRim} />
                                                            <stop offset="88%" stopColor="#ffffff" />
                                                            <stop offset="100%" stopColor={defaultBlueOrb.brightRim} />
                                                        </linearGradient>
                                                        <filter id="artGlowList" x="-12%" y="-25%" width="124%" height="150%">
                                                            <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={defaultBlueOrb.midNeon} floodOpacity="0.98" />
                                                        </filter>
                                                    </defs>
                                                    <path
                                                        d="M 48,4 L 372,4 A 24,24 0 0,1 396,28 L 396,46 A 24,24 0 0,1 372,70 L 22,70 L 6,54 L 48,4 Z"
                                                        fill="none"
                                                        stroke={defaultBlueOrb.darkRing}
                                                        strokeWidth="7.5"
                                                        strokeLinejoin="round"
                                                        filter="url(#artGlowList)"
                                                    />
                                                    <path
                                                        d="M 48,4 L 372,4 A 24,24 0 0,1 396,28 L 396,46 A 24,24 0 0,1 372,70 L 22,70 L 6,54 L 48,4 Z"
                                                        fill="url(#artFillGradList)"
                                                        stroke="url(#artStrokeGradList)"
                                                        strokeWidth="3"
                                                        strokeLinejoin="round"
                                                    />
                                                    <path
                                                        d="M 50,9 L 370,9 A 19,19 0 0,1 389,28 L 389,46 A 19,19 0 0,1 370,65 L 25,65 L 13,53 L 50,9 Z"
                                                        fill="none"
                                                        stroke={defaultBlueOrb.paleEdge}
                                                        strokeOpacity="0.65"
                                                        strokeWidth="1.2"
                                                        strokeLinejoin="round"
                                                    />
                                                </svg>

                                                <span
                                                    className="relative z-10 text-lg sm:text-[22px] font-black not-italic tracking-wide text-[#fe0005] uppercase leading-none pl-4"
                                                    style={{ textShadow: '0 0 10px rgba(254, 0, 5, 0.85)' }}
                                                >
                                                    ART
                                                </span>
                                                <div
                                                    className="relative z-10 flex items-baseline justify-center gap-2 mt-1 pl-4"
                                                    title={`Total Chart ART: ${plan?.grandTotalArtHrMins || activeDayObj.art || '30m'} (Day ${selectedDayNum} ART: ${activeDayObj.art || '30m'})`}
                                                >
                                                    <span
                                                        className="text-lg sm:text-[22px] font-black not-italic text-[#fe0005] tracking-wide leading-none whitespace-nowrap"
                                                        style={{ textShadow: '0 0 10px rgba(254, 0, 5, 0.85)' }}
                                                    >
                                                        {plan?.grandTotalArtHrMins || activeDayObj.art || '30m'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* MAIN LOWER AREA: (Side-by-Side Morning/Evening Cards + Bottom Clock/DONE) + Right MDL Pillar */}
                                        <div className="flex-1 flex flex-col sm:flex-row items-stretch gap-2.5">
                                            {/* Left + Center Main Column */}
                                            <div className="flex-1 flex flex-col justify-between gap-2.5 min-w-0">
                                                {/* TWO SIDE-BY-SIDE CARDS: Morning (Left) & Evening (Right) */}
                                                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {/* LEFT CARD: MORNING */}
                                                    <div className="rounded-[22px] rllt-schedule-frame overflow-hidden flex flex-col">
                                                        {/* Glossy Deep-Navy Sun Header */}
                                                        <div className="h-12 sm:h-[52px] bg-gradient-to-b from-[#0e4499] via-[#041840] to-[#01081a] border-b-2 border-[#7dd3fc] px-4 flex items-center justify-center gap-3 shadow-md shrink-0">
                                                            <span className="text-2xl sm:text-3xl leading-none drop-shadow-[0_0_8px_rgba(255,215,0,0.9)]">
                                                                ☀️
                                                            </span>
                                                            <span
                                                                className="text-2xl sm:text-[30px] font-black text-[#ffe600] tracking-wide leading-none"
                                                                style={{ textShadow: '0 2px 10px rgba(255, 230, 0, 0.7)' }}
                                                            >
                                                                Morning
                                                            </span>
                                                        </div>

                                                        {/* Scrollable Morning Numbered Pill List */}
                                                        <div className="flex-1 p-2.5 flex flex-col gap-1.5 overflow-y-auto max-h-[260px] sm:max-h-[285px]">
                                                            {consoleViewMode === 'seminar' ? (
                                                                seminarMorningBooks.length > 0 ? (
                                                                    seminarMorningBooks.map((bookName, idx) => (
                                                                        <div
                                                                            key={`sem_m_${idx}`}
                                                                            className="min-h-[38px] rounded-full bg-gradient-to-b from-[#ffffff] via-[#eef7ff] to-[#cde6ff] border border-[#60a5fa] px-1.5 py-1 flex items-center justify-between gap-2 shadow-[0_2px_6px_rgba(4,29,74,0.18),inset_0_1px_2px_rgba(255,255,255,0.95)] shrink-0"
                                                                        >
                                                                            <span className="w-10 sm:w-12 h-7 sm:h-8 rounded-full bg-gradient-to-b from-[#1d4ed8] via-[#0f296b] to-[#020b24] border border-[#7dd3fc] text-white font-black text-sm sm:text-lg flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(0,180,255,0.6)]">
                                                                                {idx + 1}
                                                                            </span>
                                                                            <span className="flex-1 text-center font-black text-base sm:text-xl text-[#041d4a] tracking-tight truncate px-2">
                                                                                {bookName}
                                                                            </span>
                                                                            <span className="w-8 shrink-0" />
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <div className="flex-1 flex items-center justify-center text-sm font-bold text-[#041d4a]/60 py-6">
                                                                        No Morning Books
                                                                    </div>
                                                                )
                                                            ) : morningItems.length > 0 ? (
                                                                morningItems.map((item, idx) => {
                                                                    const isPlayingItem = Boolean(activePlayingBook && activePlayingBook === item.book);
                                                                    return (
                                                                    <div
                                                                        key={`lv_m_${idx}`}
                                                                        onClick={() => onPlayBookItem && onPlayBookItem({ book: item.book, period: 'morning', time: item.time, dayNum: selectedDayNum })}
                                                                        title={onPlayBookItem ? `Click to play audio: ${item.book}` : item.book}
                                                                        className={`min-h-[38px] rounded-full bg-gradient-to-b from-[#ffffff] via-[#eef7ff] to-[#cde6ff] border px-1.5 py-1 flex items-center justify-between gap-2 shadow-[0_2px_6px_rgba(4,29,74,0.18),inset_0_1px_2px_rgba(255,255,255,0.95)] shrink-0 ${
                                                                            onPlayBookItem ? 'cursor-pointer hover:brightness-95 active:scale-[0.99] transition-all' : ''
                                                                        } ${isPlayingItem ? 'border-[#0284c7] ring-2 ring-[#38bdf8]' : 'border-[#60a5fa]'}`}
                                                                    >
                                                                        <span className="w-10 sm:w-12 h-7 sm:h-8 rounded-full bg-gradient-to-b from-[#1d4ed8] via-[#0f296b] to-[#020b24] border border-[#7dd3fc] text-white font-black text-sm sm:text-lg flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(0,180,255,0.6)]">
                                                                            {idx + 1}
                                                                        </span>
                                                                        <span
                                                                            title={item.book}
                                                                            className="flex-1 text-center font-black text-sm sm:text-lg text-[#041d4a] tracking-tight truncate px-1 flex items-center justify-center gap-1.5"
                                                                        >
                                                                            {onPlayBookItem && (
                                                                                <i className={`pi ${isPlayingItem ? 'pi-volume-up text-[#0284c7]' : 'pi-play-circle text-[#0284c7]/80'} text-sm shrink-0`}></i>
                                                                            )}
                                                                            <span className="truncate">{item.book}</span>
                                                                        </span>
                                                                        {item.time ? (
                                                                            <span className="px-2 py-0.5 rounded-full bg-[#041d4a] text-cyan-200 font-black text-[11px] sm:text-xs shrink-0">
                                                                                {item.time}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="w-6 shrink-0" />
                                                                        )}
                                                                    </div>
                                                                    );
                                                                })
                                                            ) : (
                                                                <div className="flex-1 flex items-center justify-center text-sm font-bold text-[#041d4a]/60 py-6">
                                                                    No Morning Readings
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Bottom Glossy Morning Summary Bar */}
                                                        <div className="px-2.5 pb-2 pt-1 shrink-0">
                                                            <div
                                                                className="h-9 rounded-full border-2 border-[#7dd3fc] px-4 flex items-center justify-center gap-2 shadow-md"
                                                                style={{
                                                                    background: 'linear-gradient(180deg, #e0f2fe 0%, #7dd3fc 52%, #0284c7 100%)'
                                                                }}
                                                            >
                                                                <span className="text-base leading-none">☀️</span>
                                                                <span className="font-black text-xs sm:text-sm text-[#041d4a] uppercase tracking-wider">
                                                                    {consoleViewMode === 'seminar'
                                                                        ? `Morning • ${seminarMorningBooks.length} ${seminarMorningBooks.length === 1 ? 'Book' : 'Books'}`
                                                                        : `Morning • ${morningItems.length} ${morningItems.length === 1 ? 'Item' : 'Items'}`}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* RIGHT CARD: EVENING */}
                                                    <div className="rounded-[22px] rllt-schedule-frame overflow-hidden flex flex-col">
                                                        {/* Glossy Deep-Navy Moon Header */}
                                                        <div className="h-12 sm:h-[52px] bg-gradient-to-b from-[#0e4499] via-[#041840] to-[#01081a] border-b-2 border-[#7dd3fc] px-4 flex items-center justify-center gap-3 shadow-md shrink-0">
                                                            <span className="text-2xl sm:text-3xl leading-none drop-shadow-[0_0_8px_rgba(255,230,0,0.9)]">
                                                                🌙
                                                            </span>
                                                            <span
                                                                className="text-2xl sm:text-[30px] font-black text-[#ffe600] tracking-wide leading-none"
                                                                style={{ textShadow: '0 2px 10px rgba(255, 230, 0, 0.7)' }}
                                                            >
                                                                Evening
                                                            </span>
                                                        </div>

                                                        {/* Scrollable Evening Numbered Pill List */}
                                                        <div className="flex-1 p-2.5 flex flex-col gap-1.5 overflow-y-auto max-h-[260px] sm:max-h-[285px]">
                                                            {consoleViewMode === 'seminar' ? (
                                                                seminarEveningBooks.length > 0 ? (
                                                                    seminarEveningBooks.map((bookName, idx) => (
                                                                        <div
                                                                            key={`sem_e_${idx}`}
                                                                            className="min-h-[38px] rounded-full bg-gradient-to-b from-[#ffffff] via-[#eef7ff] to-[#cde6ff] border border-[#60a5fa] px-1.5 py-1 flex items-center justify-between gap-2 shadow-[0_2px_6px_rgba(4,29,74,0.18),inset_0_1px_2px_rgba(255,255,255,0.95)] shrink-0"
                                                                        >
                                                                            <span className="w-10 sm:w-12 h-7 sm:h-8 rounded-full bg-gradient-to-b from-[#1d4ed8] via-[#0f296b] to-[#020b24] border border-[#7dd3fc] text-white font-black text-sm sm:text-lg flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(0,180,255,0.6)]">
                                                                                {idx + 1}
                                                                            </span>
                                                                            <span className="flex-1 text-center font-black text-base sm:text-xl text-[#041d4a] tracking-tight truncate px-2">
                                                                                {bookName}
                                                                            </span>
                                                                            <span className="w-8 shrink-0" />
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <div className="flex-1 flex items-center justify-center text-sm font-bold text-[#041d4a]/60 py-6">
                                                                        No Evening Books
                                                                    </div>
                                                                )
                                                            ) : eveningItems.length > 0 ? (
                                                                eveningItems.map((item, idx) => {
                                                                    const isPlayingItem = Boolean(activePlayingBook && activePlayingBook === item.book);
                                                                    return (
                                                                    <div
                                                                        key={`lv_e_${idx}`}
                                                                        onClick={() => onPlayBookItem && onPlayBookItem({ book: item.book, period: 'evening', time: item.time, dayNum: selectedDayNum })}
                                                                        title={onPlayBookItem ? `Click to play audio: ${item.book}` : item.book}
                                                                        className={`min-h-[38px] rounded-full bg-gradient-to-b from-[#ffffff] via-[#f5f0ff] to-[#e9d5ff] border px-1.5 py-1 flex items-center justify-between gap-2 shadow-[0_2px_6px_rgba(30,27,75,0.18),inset_0_1px_2px_rgba(255,255,255,0.95)] shrink-0 ${
                                                                            onPlayBookItem ? 'cursor-pointer hover:brightness-95 active:scale-[0.99] transition-all' : ''
                                                                        } ${isPlayingItem ? 'border-[#9333ea] ring-2 ring-[#d946ef]' : 'border-[#a855f7]/60'}`}
                                                                    >
                                                                        <span className="w-10 sm:w-12 h-7 sm:h-8 rounded-full bg-gradient-to-b from-[#1d4ed8] via-[#0f296b] to-[#020b24] border border-[#7dd3fc] text-white font-black text-sm sm:text-lg flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(0,180,255,0.6)]">
                                                                            {idx + 1}
                                                                        </span>
                                                                        <span
                                                                            title={item.book}
                                                                            className="flex-1 text-center font-black text-sm sm:text-lg text-[#041d4a] tracking-tight truncate px-1 flex items-center justify-center gap-1.5"
                                                                        >
                                                                            {onPlayBookItem && (
                                                                                <i className={`pi ${isPlayingItem ? 'pi-volume-up text-[#9333ea]' : 'pi-play-circle text-[#9333ea]/80'} text-sm shrink-0`}></i>
                                                                            )}
                                                                            <span className="truncate">{item.book}</span>
                                                                        </span>
                                                                        {item.time ? (
                                                                            <span className="px-2 py-0.5 rounded-full bg-[#1e1b4b] text-pink-200 font-black text-[11px] sm:text-xs shrink-0">
                                                                                {item.time}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="w-6 shrink-0" />
                                                                        )}
                                                                    </div>
                                                                    );
                                                                })
                                                            ) : (
                                                                <div className="flex-1 flex items-center justify-center text-sm font-bold text-[#041d4a]/60 py-6">
                                                                    No Evening Readings
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Bottom Glossy Pink-Magenta Evening Summary Bar */}
                                                        <div className="px-2.5 pb-2 pt-1 shrink-0">
                                                            <div
                                                                className="h-9 rounded-full border-2 border-[#f0abfc] px-4 flex items-center justify-center gap-2 shadow-md"
                                                                style={{
                                                                    background: 'linear-gradient(180deg, #ffe4fb 0%, #f472e6 55%, #d946ef 100%)'
                                                                }}
                                                            >
                                                                <span className="text-base leading-none">🌙</span>
                                                                <span className="font-black text-xs sm:text-sm text-[#041d4a] uppercase tracking-wider">
                                                                    {consoleViewMode === 'seminar'
                                                                        ? `Evening • ${seminarEveningBooks.length} ${seminarEveningBooks.length === 1 ? 'Book' : 'Books'}`
                                                                        : `Evening • ${eveningItems.length} ${eveningItems.length === 1 ? 'Item' : 'Items'}`}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* BOTTOM ROW: Pointed Hexagonal Digital Clock + Double-Ringed DONE Button */}
                                                <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                                                    {/* Bottom-Left Hexagonal Digital Clock */}
                                                    <div className="flex-[1.55] h-[78px] sm:h-[86px] relative flex items-center justify-between px-9 sm:px-12">
                                                        <svg
                                                            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                                                            viewBox="0 0 560 90"
                                                            preserveAspectRatio="none"
                                                        >
                                                            <defs>
                                                                <linearGradient id="clkFillGradList" x1="0%" y1="0%" x2="0%" y2="100%">
                                                                    <stop offset="0%" stopColor="#082e75" />
                                                                    <stop offset="28%" stopColor="#020b24" />
                                                                    <stop offset="70%" stopColor="#00030c" />
                                                                    <stop offset="100%" stopColor="#020d29" />
                                                                </linearGradient>
                                                                <linearGradient id="clkOuterStrokeList" x1="0%" y1="0%" x2="100%" y2="0%">
                                                                    <stop offset="0%" stopColor="#ffffff" />
                                                                    <stop offset="18%" stopColor={defaultBlueOrb.midNeon} />
                                                                    <stop offset="50%" stopColor={defaultBlueOrb.brightRim} />
                                                                    <stop offset="82%" stopColor={defaultBlueOrb.midNeon} />
                                                                    <stop offset="100%" stopColor="#ffffff" />
                                                                </linearGradient>
                                                                <filter id="clkGlowList" x="-8%" y="-25%" width="116%" height="150%">
                                                                    <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={defaultBlueOrb.midNeon} floodOpacity="0.98" />
                                                                </filter>
                                                            </defs>
                                                            <polygon
                                                                points="38,4 522,4 556,45 522,86 38,86 4,45"
                                                                fill="none"
                                                                stroke={defaultBlueOrb.darkRing}
                                                                strokeWidth="8"
                                                                strokeLinejoin="round"
                                                                filter="url(#clkGlowList)"
                                                            />
                                                            <polygon
                                                                points="38,4 522,4 556,45 522,86 38,86 4,45"
                                                                fill="#04194a"
                                                                stroke="url(#clkOuterStrokeList)"
                                                                strokeWidth="3"
                                                                strokeLinejoin="round"
                                                            />
                                                            <polygon
                                                                points="42,10 518,10 546,45 518,80 42,80 14,45"
                                                                fill="url(#clkFillGradList)"
                                                                stroke={defaultBlueOrb.brightRim}
                                                                strokeWidth="2"
                                                                strokeLinejoin="round"
                                                            />
                                                        </svg>

                                                        <div className="relative z-10 w-13 h-13 sm:w-[56px] sm:h-[56px] rounded-full bg-[#000614] rllt-clock-dial flex items-center justify-center shrink-0">
                                                            {Array.from({ length: 12 }, (_, i) => (
                                                                <span
                                                                    key={i}
                                                                    className="absolute w-[1.5px] h-1.5 bg-cyan-200/90"
                                                                    style={{
                                                                        transform: `rotate(${i * 30}deg) translateY(-21px)`
                                                                    }}
                                                                />
                                                            ))}
                                                            <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#00ffff] z-10"></div>
                                                            <div className="absolute w-[2.5px] h-4 bg-white top-3 left-1/2 -translate-x-1/2 origin-bottom rounded shadow-[0_0_8px_#00ffff]"></div>
                                                            <div className="absolute w-4 h-[2.5px] bg-cyan-100 top-1/2 left-1/2 origin-left rotate-[22deg] rounded shadow-[0_0_8px_#00ffff]"></div>
                                                        </div>

                                                        <div className="relative z-10 flex-1 flex items-baseline justify-center gap-2 sm:gap-2.5">
                                                            <span
                                                                className="rllt-digital-clock text-xl sm:text-[32px] font-black text-white tracking-wider leading-none"
                                                                style={{
                                                                    textShadow:
                                                                        '0 0 8px #ffffff, 0 0 18px #00d9ff, 0 0 28px #0055ff'
                                                                }}
                                                            >
                                                                {clockParts.timeStr}
                                                            </span>
                                                            <span
                                                                className="text-sm sm:text-[19px] font-black text-[#00ffd5] uppercase tracking-wider"
                                                                style={{
                                                                    textShadow: '0 0 14px rgba(0, 255, 213, 0.95)'
                                                                }}
                                                            >
                                                                {clockParts.ampm}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Bottom-Right Double-Ringed DONE Button */}
                                                    <button
                                                        type="button"
                                                        onClick={toggleDayDone}
                                                        className="flex-1 h-[78px] sm:h-[86px] rounded-full p-[4px] rllt-done-outer transition-all cursor-pointer hover:scale-[1.02] active:scale-95 relative"
                                                    >
                                                        <div
                                                            className={`w-full h-full rounded-full px-5 flex items-center justify-center gap-3.5 ${
                                                                isCurrentDayDone
                                                                    ? 'bg-gradient-to-b from-[#16a34a] via-[#15803d] to-[#052e16] border-2 border-[#86efac]'
                                                                    : 'rllt-done-inner'
                                                            }`}
                                                        >
                                                            <span
                                                                className="text-2xl sm:text-[30px] font-black tracking-wider text-white uppercase"
                                                                style={{
                                                                    textShadow: '0 2px 12px rgba(0, 215, 255, 0.95), 0 0 2px #ffffff'
                                                                }}
                                                            >
                                                                DONE
                                                            </span>
                                                            <div
                                                                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-[0_0_14px_rgba(255,255,255,0.9)] ${
                                                                    isCurrentDayDone
                                                                        ? 'bg-white text-emerald-700'
                                                                        : 'bg-gradient-to-b from-white to-[#dbeafe] text-[#021238]'
                                                                }`}
                                                            >
                                                                <i className="pi pi-check text-xl sm:text-2xl font-black"></i>
                                                            </div>
                                                        </div>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Far-Right Vertical Pillar (MDL | FACET | PHASE) */}
                                            <div className="sm:w-[54px] shrink-0 rounded-[24px] rllt-pillar-box p-2 flex items-center justify-center relative overflow-hidden">
                                                <div
                                                    className="hidden sm:block pointer-events-none absolute bottom-3 -left-2 w-20 h-[3px] -rotate-[38deg]"
                                                    style={{
                                                        background: `linear-gradient(90deg, transparent 0%, ${defaultBlueOrb.brightRim} 50%, transparent 100%)`,
                                                        boxShadow: `0 0 10px ${defaultBlueOrb.midNeon}`
                                                    }}
                                                ></div>
                                                <span
                                                    className="text-white font-black text-sm sm:text-[17px] tracking-[0.16em] uppercase whitespace-nowrap sm:[writing-mode:vertical-rl] sm:rotate-180"
                                                    style={{ textShadow: `0 0 10px ${defaultBlueOrb.midNeon}` }}
                                                >
                                                    MDL {plan?.mdl || 5} &nbsp;|&nbsp; FACET {plan?.fct || 2} &nbsp;|&nbsp; PHASE {plan?.phs || 1}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                <div className="relative z-10 flex flex-col lg:flex-row items-stretch gap-2.5 h-full">
                                    {/* CENTER-LEFT COLUMN (Calendar + Pointed Hexagonal Digital Clock) */}
                                    <div className="flex-[1.34] flex flex-col justify-between gap-2.5">
                                        {/* Calendar Section */}
                                        <div className="flex-1 px-1 sm:px-2 pt-0.5 pb-1 flex flex-col justify-between">
                                            {/* Top Glossy 3D Day Pill Banner (Dynamic Color Ball Highlight) */}
                                            <div className="w-full max-w-[430px] mx-auto h-12 sm:h-[54px] rounded-full rllt-day-pill-themed flex items-center justify-center px-4 mb-1.5">
                                                <span
                                                    className="text-2xl sm:text-[30px] font-black tracking-wide transition-colors duration-300"
                                                    style={{ color: activeOrb.textColor }}
                                                >
                                                    Day {selectedDayNum}
                                                </span>
                                            </div>

                                            {/* Month & Year Header with Backward (<) and Forward (>) Chevron Arrows matching Day */}
                                            <div className="flex items-center justify-center gap-3 sm:gap-5 my-1 px-2">
                                                <button
                                                    type="button"
                                                    onClick={handlePrevMonth}
                                                    title="Previous Month"
                                                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#0B2149]/10 hover:bg-[#0B2149]/20 active:scale-95 text-[#041d4a] flex items-center justify-center transition-all cursor-pointer shadow-sm"
                                                >
                                                    <i className="pi pi-chevron-left text-base sm:text-xl font-black"></i>
                                                </button>

                                                <span className="text-lg sm:text-[23px] font-black text-[#041d4a] tracking-widest uppercase min-w-[180px] sm:min-w-[230px] text-center whitespace-nowrap">
                                                    {activeMonthName} &nbsp; {activeYear}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={handleNextMonth}
                                                    title="Next Month"
                                                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#0B2149]/10 hover:bg-[#0B2149]/20 active:scale-95 text-[#041d4a] flex items-center justify-center transition-all cursor-pointer shadow-sm"
                                                >
                                                    <i className="pi pi-chevron-right text-base sm:text-xl font-black"></i>
                                                </button>
                                            </div>

                                            {/* 7 Weekday Header Pills (SUN .. SAT) in Glossy 3D Tray */}
                                            <div className="grid grid-cols-7 gap-1.5 mb-2 p-1 rounded-xl bg-gradient-to-b from-[#c4e2ff] to-[#80baff] border-2 border-[#3b82f6] shadow-[0_3px_8px_rgba(3,30,88,0.38),inset_0_1.5px_2px_rgba(255,255,255,0.95)]">
                                                {WEEKDAY_LABELS.map((wd, idx) => {
                                                    const isActiveWd = idx === activeWeekdayIdx;
                                                    return (
                                                        <div
                                                            key={wd}
                                                            className={`py-1.5 rounded-lg text-center font-black text-xs sm:text-sm tracking-wider transition-all ${
                                                                isActiveWd
                                                                    ? 'rllt-cal-cell-active border'
                                                                    : 'text-[#041d4a]'
                                                            }`}
                                                            style={
                                                                isActiveWd
                                                                    ? {
                                                                          borderColor: activeOrb.paleEdge,
                                                                          color: activeOrb.color === '#fafa33' ? '#1c1917' : '#ffffff'
                                                                      }
                                                                    : undefined
                                                            }
                                                        >
                                                            {wd}
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Calendar Days Grid inside Soft Beveled Frame */}
                                            <div className="p-2 rounded-2xl bg-[#dff0ff]/70 border-2 border-[#6cb8ff] shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),0_4px_10px_rgba(4,29,74,0.22)]">
                                                <div className="grid grid-cols-7 gap-1.5">
                                                    {calendarCells.map((cell, idx) => {
                                                        if (cell === null) {
                                                            return (
                                                                <div
                                                                    key={`empty_${idx}`}
                                                                    className="h-9 sm:h-10 rounded-lg rllt-cal-cell opacity-75 border border-white/80"
                                                                />
                                                            );
                                                        }
                                                        const { calDate, chartDayNum, isChartDay, isDayOne, isSelected } = cell;
                                                        const isDone = isChartDay && completedDays.has(chartDayNum);
                                                        return (
                                                            <button
                                                                key={`cal_${calDate}`}
                                                                type="button"
                                                                disabled={!isChartDay}
                                                                title={
                                                                    isChartDay
                                                                        ? `Day ${chartDayNum}${isDayOne ? ' (Start Date)' : ''} — ${calDate} ${activeMonthName} ${activeYear}`
                                                                        : `${calDate} ${activeMonthName} ${activeYear}`
                                                                }
                                                                onClick={() => isChartDay && setSelectedDayNum(chartDayNum)}
                                                                className={`h-9 sm:h-10 rounded-lg font-black text-base sm:text-xl flex items-center justify-center relative transition-all ${
                                                                    isSelected
                                                                        ? 'rllt-cal-cell-active scale-105 z-10 border cursor-pointer'
                                                                        : isDone
                                                                        ? 'bg-emerald-100 text-emerald-900 border-2 border-emerald-500 cursor-pointer hover:scale-105'
                                                                        : isDayOne
                                                                        ? 'bg-sky-200/95 text-[#041d4a] border-2 border-[#0284c7] cursor-pointer hover:scale-105 shadow-sm'
                                                                        : isChartDay
                                                                        ? 'rllt-cal-cell text-[#041d4a] hover:bg-blue-200 border border-[#60a5fa]/75 cursor-pointer'
                                                                        : 'rllt-cal-cell opacity-45 text-[#041d4a]/45 border border-white/60 cursor-default'
                                                                }`}
                                                                style={
                                                                    isSelected
                                                                        ? {
                                                                              borderColor: activeOrb.paleEdge,
                                                                              color: activeOrb.color === '#fafa33' ? '#1c1917' : '#ffffff'
                                                                          }
                                                                        : undefined
                                                                }
                                                            >
                                                                <span>{calDate}</span>
                                                                {isDone && (
                                                                    <span
                                                                        className={`absolute top-0.5 right-0.5 text-[9px] font-black leading-none ${
                                                                            isSelected
                                                                                ? activeOrb.color === '#fafa33'
                                                                                    ? 'text-emerald-900'
                                                                                    : 'text-emerald-200'
                                                                                : 'text-emerald-600'
                                                                        }`}
                                                                    >
                                                                        ✓
                                                                    </span>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bottom-Left Double-Bezel Pointed Hexagonal Digital Clock (< 🕒 10:24:37 AM >) */}
                                        <div className="h-[80px] sm:h-[90px] relative flex items-center justify-between px-9 sm:px-12">
                                            <svg
                                                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                                                viewBox="0 0 560 90"
                                                preserveAspectRatio="none"
                                            >
                                                <defs>
                                                    <linearGradient id="clkFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                                        <stop offset="0%" stopColor="#082e75" />
                                                        <stop offset="28%" stopColor="#020b24" />
                                                        <stop offset="70%" stopColor="#00030c" />
                                                        <stop offset="100%" stopColor="#020d29" />
                                                    </linearGradient>
                                                    <linearGradient id="clkOuterStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                                                        <stop offset="0%" stopColor="#ffffff" />
                                                        <stop offset="18%" stopColor={defaultBlueOrb.midNeon} />
                                                        <stop offset="50%" stopColor={defaultBlueOrb.brightRim} />
                                                        <stop offset="82%" stopColor={defaultBlueOrb.midNeon} />
                                                        <stop offset="100%" stopColor="#ffffff" />
                                                    </linearGradient>
                                                    <filter id="clkGlow" x="-8%" y="-25%" width="116%" height="150%">
                                                        <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={defaultBlueOrb.midNeon} floodOpacity="0.98" />
                                                    </filter>
                                                </defs>
                                                {/* Thick Outer Theme Halo Ring */}
                                                <polygon
                                                    points="38,4 522,4 556,45 522,86 38,86 4,45"
                                                    fill="none"
                                                    stroke={defaultBlueOrb.darkRing}
                                                    strokeWidth="8"
                                                    strokeLinejoin="round"
                                                    filter="url(#clkGlow)"
                                                />
                                                {/* Main Chrome Outer Hexagonal Bezel */}
                                                <polygon
                                                    points="38,4 522,4 556,45 522,86 38,86 4,45"
                                                    fill="#04194a"
                                                    stroke="url(#clkOuterStroke)"
                                                    strokeWidth="3"
                                                    strokeLinejoin="round"
                                                />
                                                {/* Inner Jet-Black Hexagonal Screen with Razor-White/Theme Rim */}
                                                <polygon
                                                    points="42,10 518,10 546,45 518,80 42,80 14,45"
                                                    fill="url(#clkFillGrad)"
                                                    stroke={defaultBlueOrb.brightRim}
                                                    strokeWidth="2"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>

                                            {/* Glowing Neon Analog Clock Icon with 12 Crisp Hour Ticks */}
                                            <div className="relative z-10 w-13 h-13 sm:w-[58px] sm:h-[58px] rounded-full bg-[#000614] rllt-clock-dial flex items-center justify-center shrink-0">
                                                {Array.from({ length: 12 }, (_, i) => (
                                                    <span
                                                        key={i}
                                                        className="absolute w-[1.5px] h-1.5 bg-cyan-200/90"
                                                        style={{
                                                            transform: `rotate(${i * 30}deg) translateY(-22px)`
                                                        }}
                                                    />
                                                ))}
                                                <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#00ffff] z-10"></div>
                                                <div className="absolute w-[2px] h-4 bg-white top-3 left-1/2 -translate-x-1/2 origin-bottom rounded shadow-[0_0_8px_#00ffff]"></div>
                                                <div className="absolute w-4 h-[2px] bg-cyan-100 top-1/2 left-1/2 origin-left rotate-[22deg] rounded shadow-[0_0_8px_#00ffff]"></div>
                                            </div>

                                            {/* 7-Segment Style Digital Time Readout */}
                                            <div className="relative z-10 flex-1 flex items-baseline justify-center gap-2 sm:gap-2.5">
                                                <span
                                                    className="rllt-digital-clock text-xl sm:text-[34px] font-black text-white tracking-wider leading-none"
                                                    style={{
                                                        textShadow:
                                                            '0 0 8px #ffffff, 0 0 18px #00d9ff, 0 0 28px #0055ff'
                                                    }}
                                                >
                                                    {clockParts.timeStr}
                                                </span>
                                                <span
                                                    className="text-sm sm:text-[20px] font-black text-[#00ffd5] uppercase tracking-wider"
                                                    style={{
                                                        textShadow: '0 0 14px rgba(0, 255, 213, 0.95)'
                                                    }}
                                                >
                                                    {clockParts.ampm}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* RIGHT SIDE COLUMN: Slanted ART Tab on Top + (Schedule Card & DONE + Right MDL Pillar) Below */}
                                    <div className="flex-1 flex flex-col gap-2.5 min-w-[305px]">
                                        {/* Top-Right Slanted-Left ART Panel — Normal Theme Box, Red #FE0005 Text Only */}
                                        <div className="h-[68px] sm:h-[74px] relative flex flex-col items-center justify-center px-8">
                                            <svg
                                                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                                                viewBox="0 0 400 74"
                                                preserveAspectRatio="none"
                                            >
                                                <defs>
                                                    <linearGradient id="artFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                                        <stop offset="0%" stopColor="#0f49a6" />
                                                        <stop offset="32%" stopColor="#031438" />
                                                        <stop offset="70%" stopColor="#00040f" />
                                                        <stop offset="100%" stopColor="#020d26" />
                                                    </linearGradient>
                                                    <linearGradient id="artStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                                        <stop offset="0%" stopColor="#ffffff" />
                                                        <stop offset="24%" stopColor={defaultBlueOrb.midNeon} />
                                                        <stop offset="60%" stopColor={defaultBlueOrb.brightRim} />
                                                        <stop offset="88%" stopColor="#ffffff" />
                                                        <stop offset="100%" stopColor={defaultBlueOrb.brightRim} />
                                                    </linearGradient>
                                                    <filter id="artGlow" x="-12%" y="-25%" width="124%" height="150%">
                                                        <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={defaultBlueOrb.midNeon} floodOpacity="0.98" />
                                                    </filter>
                                                </defs>
                                                {/* Thick Outer Theme Glow Ring */}
                                                <path
                                                    d="M 48,4 L 372,4 A 24,24 0 0,1 396,28 L 396,46 A 24,24 0 0,1 372,70 L 22,70 L 6,54 L 48,4 Z"
                                                    fill="none"
                                                    stroke={defaultBlueOrb.darkRing}
                                                    strokeWidth="7.5"
                                                    strokeLinejoin="round"
                                                    filter="url(#artGlow)"
                                                />
                                                {/* Main Jet-Black/Navy Slanted Bevel Body with Razor-White/Theme Border */}
                                                <path
                                                    d="M 48,4 L 372,4 A 24,24 0 0,1 396,28 L 396,46 A 24,24 0 0,1 372,70 L 22,70 L 6,54 L 48,4 Z"
                                                    fill="url(#artFillGrad)"
                                                    stroke="url(#artStrokeGrad)"
                                                    strokeWidth="3"
                                                    strokeLinejoin="round"
                                                />
                                                {/* Inner Metallic Rim Highlight */}
                                                <path
                                                    d="M 50,9 L 370,9 A 19,19 0 0,1 389,28 L 389,46 A 19,19 0 0,1 370,65 L 25,65 L 13,53 L 50,9 Z"
                                                    fill="none"
                                                    stroke={defaultBlueOrb.paleEdge}
                                                    strokeOpacity="0.65"
                                                    strokeWidth="1.2"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>

                                            <span
                                                className="relative z-10 text-lg sm:text-[22px] font-black not-italic tracking-wide text-[#fe0005] uppercase leading-none pl-4"
                                                style={{ textShadow: '0 0 10px rgba(254, 0, 5, 0.85)' }}
                                            >
                                                ART
                                            </span>
                                            <div
                                                className="relative z-10 flex items-baseline justify-center gap-2 mt-1 pl-4"
                                                title={`Total Chart ART: ${plan?.grandTotalArtHrMins || activeDayObj.art || '30m'} (Day ${selectedDayNum} ART: ${activeDayObj.art || '30m'})`}
                                            >
                                                <span
                                                    className="text-lg sm:text-[22px] font-black not-italic text-[#fe0005] tracking-wide leading-none whitespace-nowrap"
                                                    style={{ textShadow: '0 0 10px rgba(254, 0, 5, 0.85)' }}
                                                >
                                                    {plan?.grandTotalArtHrMins || activeDayObj.art || '30m'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Lower Right Area: (Morning/Evening Schedule Card + DONE Button) on Left + (MDL | FACET | PHASE Pillar) on Right */}
                                        <div className="flex-1 flex flex-col sm:flex-row items-stretch gap-2.5">
                                            {/* Schedule Card + DONE Button Column */}
                                            <div className="flex-1 flex flex-col gap-2.5 min-w-[235px]">
                                                {/* Center-Right Morning & Evening Schedule Card with Double Cobalt/Cyan Neon Frame */}
                                                <div className="flex-1 rounded-[20px] rllt-schedule-frame overflow-hidden flex flex-col">
                                                    {/* Deep Jet-Black/Navy Card Header with List & Grid Icons */}
                                                    <div className="h-10 bg-gradient-to-b from-[#0a3580] via-[#031236] to-[#01071a] border-b-2 border-[#67e8f9] px-3.5 flex items-center justify-between shadow-md">
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewLayout('list')}
                                                            title="List View"
                                                            className={`p-1 rounded transition-colors cursor-pointer ${
                                                                viewLayout === 'list' ? 'text-cyan-300 bg-white/15' : 'text-white/80 hover:text-white'
                                                            }`}
                                                        >
                                                            <i className="pi pi-list text-base font-bold"></i>
                                                        </button>
                                                        <span
                                                            className="text-xs sm:text-[13px] font-black text-cyan-200 tracking-widest uppercase"
                                                            title={`${activeDayObj.chap} Chp • ${activeDayObj.verse} Ver`}
                                                        >
                                                            DAILY BREAD
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewLayout('grid')}
                                                            title="Grid View"
                                                            className={`p-1 rounded transition-colors cursor-pointer ${
                                                                viewLayout === 'grid' ? 'text-cyan-300 bg-white/15' : 'text-white/80 hover:text-white'
                                                            }`}
                                                        >
                                                            <i className="pi pi-th-large text-base font-bold"></i>
                                                        </button>
                                                    </div>

                                                    {/* Headings + Numbered Reading List Body (Scrollable when items exceed box height) */}
                                                    {viewLayout === 'list' ? (
                                                        <div className="flex-1 p-2 sm:p-2.5 flex flex-col gap-1.5 overflow-y-auto max-h-[290px] sm:max-h-[310px]">
                                                            {scheduleSlots.map((slot, idx) => {
                                                                if (slot.type === 'morning_header') {
                                                                    return (
                                                                        <div
                                                                            key={`m_hdr_${idx}`}
                                                                            className="w-full h-8 sm:h-9 rounded-full rllt-day-pill border border-[#38bdf8] flex items-center justify-center gap-2 px-3 shadow shrink-0"
                                                                        >
                                                                            <span className="text-lg leading-none">☀️</span>
                                                                            <span className="font-black text-sm sm:text-base text-[#041d4a] tracking-wide">
                                                                                Morning
                                                                            </span>
                                                                        </div>
                                                                    );
                                                                }

                                                                if (slot.type === 'evening_header') {
                                                                    return (
                                                                        <div
                                                                            key={`e_hdr_${idx}`}
                                                                            className="w-full h-8 sm:h-9 rounded-full border-2 border-[#f0abfc] flex items-center justify-center gap-2 px-3 shadow-md shrink-0 mt-1"
                                                                            style={{
                                                                                background:
                                                                                    'linear-gradient(180deg, #ffe4fb 0%, #f472e6 55%, #d946ef 100%)'
                                                                            }}
                                                                        >
                                                                            <span className="text-base leading-none">🌙</span>
                                                                            <span className="font-black text-sm sm:text-base text-[#041d4a] tracking-wide">
                                                                                Evening
                                                                            </span>
                                                                        </div>
                                                                    );
                                                                }

                                                                if (slot.type === 'empty_notice') {
                                                                    return (
                                                                        <div
                                                                            key={`empty_${idx}`}
                                                                            className="text-center text-xs font-bold text-[#041d4a]/60 py-1.5"
                                                                        >
                                                                            {slot.text}
                                                                        </div>
                                                                    );
                                                                }

                                                                const isPlayingSlot = Boolean(activePlayingBook && activePlayingBook === slot.book);
                                                                return (
                                                                    <div
                                                                        key={`item_${idx}`}
                                                                        onClick={() => onPlayBookItem && onPlayBookItem({ book: slot.book, period: slot.period, time: slot.time, dayNum: selectedDayNum })}
                                                                        title={onPlayBookItem ? `Click to play audio: ${slot.book}` : slot.book}
                                                                        className={`flex items-center gap-2 min-h-[34px] border-b border-[#3b82f6]/30 last:border-b-0 pb-0.5 shrink-0 ${
                                                                            onPlayBookItem ? 'cursor-pointer group' : ''
                                                                        }`}
                                                                    >
                                                                        {/* Left Serial Number Circle (1, 2, 3...) ONLY for reading items */}
                                                                        <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full rllt-day-pill border flex items-center justify-center font-black text-[#041d4a] text-sm sm:text-base shrink-0 shadow transition-transform ${
                                                                            onPlayBookItem ? 'group-hover:scale-105' : ''
                                                                        } ${isPlayingSlot ? 'border-[#0284c7] ring-2 ring-[#38bdf8]' : 'border-[#0284c7]'}`}>
                                                                            {slot.serialNum}
                                                                        </div>

                                                                        {/* Right Reading Item Content */}
                                                                        <div
                                                                            className={`flex-1 min-h-[32px] rounded-xl px-2.5 py-1 flex items-center justify-between gap-1.5 border shadow-sm min-w-0 transition-all ${
                                                                                onPlayBookItem ? 'group-hover:brightness-95 group-active:scale-[0.99]' : ''
                                                                            } ${
                                                                                slot.period === 'evening'
                                                                                    ? isPlayingSlot
                                                                                        ? 'bg-gradient-to-r from-[#e9d5ff] to-[#f5d0fe] border-[#9333ea] ring-2 ring-[#d946ef] text-[#1e1b4b]'
                                                                                        : 'bg-gradient-to-r from-[#f3e8ff] to-[#fae8ff] border-[#c084fc] text-[#1e1b4b]'
                                                                                    : isPlayingSlot
                                                                                        ? 'bg-gradient-to-r from-[#d1fae5] to-[#bae6fd] border-[#0284c7] ring-2 ring-[#38bdf8] text-[#064e3b]'
                                                                                        : 'bg-gradient-to-r from-[#ecfdf5] to-[#e0f2fe] border-[#38bdf8] text-[#064e3b]'
                                                                            }`}
                                                                        >
                                                                            <span
                                                                                title={onPlayBookItem ? `Click to play audio: ${slot.book}` : slot.book}
                                                                                className="font-black text-xs sm:text-[13px] tracking-tight leading-tight flex items-center gap-1.5 min-w-0"
                                                                            >
                                                                                {onPlayBookItem && (
                                                                                    <i
                                                                                        className={`pi ${
                                                                                            isPlayingSlot
                                                                                                ? 'pi-volume-up'
                                                                                                : 'pi-play-circle'
                                                                                        } text-sm shrink-0 ${
                                                                                            slot.period === 'evening'
                                                                                                ? 'text-[#7e22ce]'
                                                                                                : 'text-[#0284c7]'
                                                                                        }`}
                                                                                    ></i>
                                                                                )}
                                                                                <span>{slot.book}</span>
                                                                            </span>
                                                                            {slot.time && (
                                                                                <span
                                                                                    className={`text-[11px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                                                                                        slot.period === 'evening'
                                                                                            ? 'bg-[#1e1b4b] text-pink-200'
                                                                                            : 'bg-[#041d4a] text-cyan-200'
                                                                                    }`}
                                                                                >
                                                                                    {slot.time}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        /* Compact Grid View of Morning & Evening Readings */
                                                        <div className="flex-1 p-3 flex flex-col gap-3 overflow-y-auto max-h-[310px]">
                                                            <div>
                                                                <div className="h-8 rounded-full rllt-day-pill border border-[#38bdf8] px-3 flex items-center justify-center gap-2 shadow mb-2">
                                                                    <span>☀️</span>
                                                                    <span className="font-black text-sm text-[#041d4a]">Morning</span>
                                                                </div>
                                                                <div className="grid grid-cols-1 gap-1.5">
                                                                    {morningItems.length > 0 ? (
                                                                        morningItems.map((item, i) => {
                                                                            const isPlayingItem = Boolean(activePlayingBook && activePlayingBook === item.book);
                                                                            return (
                                                                            <div
                                                                                key={i}
                                                                                onClick={() => onPlayBookItem && onPlayBookItem({ book: item.book, period: 'morning', time: item.time, dayNum: selectedDayNum })}
                                                                                title={onPlayBookItem ? `Click to play audio: ${item.book}` : item.book}
                                                                                className={`p-2 rounded-xl bg-white/85 border flex items-center justify-between text-xs font-black text-[#041d4a] ${
                                                                                    onPlayBookItem ? 'cursor-pointer hover:bg-sky-50 active:scale-[0.99] transition-all' : ''
                                                                                } ${isPlayingItem ? 'border-[#0284c7] ring-2 ring-[#38bdf8]' : 'border-[#0284c7]'}`}
                                                                            >
                                                                                <span className="flex items-center gap-1.5">
                                                                                    {onPlayBookItem && (
                                                                                        <i className={`pi ${isPlayingItem ? 'pi-volume-up' : 'pi-play-circle'} text-sm text-[#0284c7]`}></i>
                                                                                    )}
                                                                                    <span>{item.book}</span>
                                                                                </span>
                                                                                {item.time && (
                                                                                    <span className="px-1.5 py-0.5 rounded bg-[#041d4a] text-cyan-200">
                                                                                        {item.time}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            );
                                                                        })
                                                                    ) : (
                                                                        <div className="text-center text-xs font-bold text-[#041d4a]/60 py-2">
                                                                            No Morning Readings
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <div
                                                                    className="h-8 rounded-full border-2 border-[#f0abfc] px-3 flex items-center justify-center gap-2 shadow mb-2"
                                                                    style={{
                                                                        background:
                                                                            'linear-gradient(180deg, #ffe4fb 0%, #f472e6 55%, #d946ef 100%)'
                                                                    }}
                                                                >
                                                                    <span>🌙</span>
                                                                    <span className="font-black text-sm text-[#041d4a]">Evening</span>
                                                                </div>
                                                                <div className="grid grid-cols-1 gap-1.5">
                                                                    {eveningItems.length > 0 ? (
                                                                        eveningItems.map((item, i) => {
                                                                            const isPlayingItem = Boolean(activePlayingBook && activePlayingBook === item.book);
                                                                            return (
                                                                            <div
                                                                                key={i}
                                                                                onClick={() => onPlayBookItem && onPlayBookItem({ book: item.book, period: 'evening', time: item.time, dayNum: selectedDayNum })}
                                                                                title={onPlayBookItem ? `Click to play audio: ${item.book}` : item.book}
                                                                                className={`p-2 rounded-xl bg-white/85 border flex items-center justify-between text-xs font-black text-[#1e1b4b] ${
                                                                                    onPlayBookItem ? 'cursor-pointer hover:bg-fuchsia-50 active:scale-[0.99] transition-all' : ''
                                                                                } ${isPlayingItem ? 'border-[#9333ea] ring-2 ring-[#d946ef]' : 'border-[#db2777]'}`}
                                                                            >
                                                                                <span className="flex items-center gap-1.5">
                                                                                    {onPlayBookItem && (
                                                                                        <i className={`pi ${isPlayingItem ? 'pi-volume-up' : 'pi-play-circle'} text-sm text-[#7e22ce]`}></i>
                                                                                    )}
                                                                                    <span>{item.book}</span>
                                                                                </span>
                                                                                {item.time && (
                                                                                    <span className="px-1.5 py-0.5 rounded bg-[#1e1b4b] text-pink-200">
                                                                                        {item.time}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            );
                                                                        })
                                                                    ) : (
                                                                        <div className="text-center text-xs font-bold text-[#041d4a]/60 py-2">
                                                                            No Evening Readings
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Bottom-Right Double-Ringed Glossy Jet-Navy DONE Button */}
                                                <button
                                                    type="button"
                                                    onClick={toggleDayDone}
                                                    className="h-[80px] sm:h-[90px] rounded-full p-[4px] rllt-done-outer transition-all cursor-pointer hover:scale-[1.02] active:scale-95 relative"
                                                >
                                                    <div
                                                        className={`w-full h-full rounded-full px-5 flex items-center justify-center gap-3.5 ${
                                                            isCurrentDayDone
                                                                ? 'bg-gradient-to-b from-[#16a34a] via-[#15803d] to-[#052e16] border-2 border-[#86efac]'
                                                                : 'rllt-done-inner'
                                                        }`}
                                                    >
                                                        <span
                                                            className="text-2xl sm:text-[32px] font-black tracking-wider text-white uppercase"
                                                            style={{
                                                                textShadow: '0 2px 12px rgba(0, 215, 255, 0.95), 0 0 2px #ffffff'
                                                            }}
                                                        >
                                                            DONE
                                                        </span>
                                                        <div
                                                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-[0_0_14px_rgba(255,255,255,0.9)] ${
                                                                isCurrentDayDone
                                                                    ? 'bg-white text-emerald-700'
                                                                    : 'bg-gradient-to-b from-white to-[#dbeafe] text-[#021238]'
                                                            }`}
                                                        >
                                                            <i className="pi pi-check text-xl sm:text-2xl font-black"></i>
                                                        </div>
                                                    </div>
                                                </button>
                                            </div>

                                            {/* Far-Right Vertical Pillar (MDL | FACET | PHASE) positioned below ART Panel */}
                                            <div className="sm:w-[54px] shrink-0 rounded-[24px] rllt-pillar-box p-2 flex items-center justify-center relative overflow-hidden">
                                                {/* Subtle Diagonal Theme Glow Slash at Bottom matching Reference */}
                                                <div
                                                    className="pointer-events-none hidden sm:block absolute bottom-3 -left-2 w-20 h-[3px] -rotate-[38deg]"
                                                    style={{
                                                        background: `linear-gradient(90deg, transparent 0%, ${defaultBlueOrb.brightRim} 50%, transparent 100%)`,
                                                        boxShadow: `0 0 10px ${defaultBlueOrb.midNeon}`
                                                    }}
                                                ></div>
                                                <span
                                                    className="text-white font-black text-sm sm:text-[17px] tracking-[0.16em] uppercase whitespace-nowrap sm:[writing-mode:vertical-rl] sm:rotate-180"
                                                    style={{ textShadow: `0 0 10px ${defaultBlueOrb.midNeon}` }}
                                                >
                                                    MDL {plan?.mdl || 5} &nbsp;|&nbsp; FACET {plan?.fct || 2} &nbsp;|&nbsp; PHASE {plan?.phs || 1}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ChartDoneReportModal
                visible={showDoneReport}
                onHide={() => setShowDoneReport(false)}
                chartName={plan?.chartName || `MAIN CHART - ${totalDays} DAYS`}
                moduleVal={plan?.mdl || 5}
                facetVal={plan?.fct || 2}
                phaseVal={plan?.phs || 1}
                dayNum={selectedDayNum}
                startTime={plan?.selectedTimeText || ''}
                records={doneReportRecords}
                isLoading={isDoneReportLoading}
                onOpenChartStudents={() => {
                    setShowDoneReport(false);
                    handleOpenChartStudents();
                }}
                onOpenFullReport={() => {
                    setShowDoneReport(false);
                    navigate(
                        userRole === 'student'
                            ? '/dashboard/student/student-chart-report'
                            : '/admin/reports/student-chart-report'
                    );
                }}
            />
        </div>
    );
};

export default ReadingPlanStudentView;
