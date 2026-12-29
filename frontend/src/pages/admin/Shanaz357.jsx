import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Toast } from 'primereact/toast';
import { formatBookHoverTooltip } from '../../utils/bookUtils';
import InstantBookTooltip from '../../components/common/InstantBookTooltip';
import { BookSegmentsBar, WeeklyTrainingDaysPanel } from '../../components/common/BookSegmentsAndWeekdaysPanel';
import {
    DEFAULT_WEEKDAY_PRESETS,
    formatIsoDate,
    generateScheduledDates,
    getOrderedWeekdays
} from '../../utils/trainingScheduleUtils';


const parseTime = (t) => {
    if (!t) return 0;
    t = t.toString().trim().toLowerCase();
    if (t.includes('h')) {
        const match = t.match(/(\d+)h\.?(\d+)m?/);
        if (match) {
            return (parseInt(match[1] || 0) * 60) + parseInt(match[2] || 0);
        }
    } else if (t.includes('.')) {
        const parts = t.split('.');
        let sStr = parts[1] || "0";
        if (sStr.length === 1) sStr += '0';
        return parseInt(parts[0] || 0) + (parseInt(sStr.substring(0, 2)) / 60);
    } else {
        return parseInt(t) || 0;
    }
    return 0;
};

const formatSum = (totalMins) => {
    const rawMins = Math.round(totalMins);
    if (rawMins === 0) return '0 Mins';
    return rawMins >= 60 ? `${Math.floor(rawMins / 60)} Hr ${rawMins % 60} Mins` : `${rawMins} Mins`;
};

const STANDARD_BOOKS = [
    "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA",
    "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO",
    "ECC", "SOS", "ISA", "JER", "LAM", "EZE", "DAN", "HOS", "JOE", "AMO",
    "OBA", "JON", "MIC", "NAH", "HAB", "ZEP", "HAG", "ZEC", "MAL",
    "MAT", "MAR", "LUK", "JOH", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH",
    "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAM",
    "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV"
];

const getBookColorConfig = (index) => {
    // Old Testament group colors based on screenshot
    if (index >= 0 && index <= 4) return { text: 'text-[#c00000]', bg: 'bg-[#c00000]', activeText: 'text-white' }; // Red
    if (index >= 5 && index <= 16) return { text: 'text-[#a67c00]', bg: 'bg-[#a67c00]', activeText: 'text-white' }; // Gold/Brown
    if (index >= 17 && index <= 21) return { text: 'text-[#007020]', bg: 'bg-[#007020]', activeText: 'text-white' }; // Green
    if (index >= 22 && index <= 26) return { text: 'text-[#0055a4]', bg: 'bg-[#0055a4]', activeText: 'text-white' }; // Blue
    if (index >= 27 && index <= 38) return { text: 'text-[#4b0082]', bg: 'bg-[#4b0082]', activeText: 'text-white' }; // Purple

    // New Testament group colors based on screenshot
    if (index >= 39 && index <= 42) return { text: 'text-[#c00000]', bg: 'bg-[#c00000]', activeText: 'text-white' }; // Red (Gospels)
    if (index === 43) return { text: 'text-[#a67c00]', bg: 'bg-[#a67c00]', activeText: 'text-white' }; // Gold (Acts)
    if (index >= 44 && index <= 55) return { text: 'text-[#007020]', bg: 'bg-[#007020]', activeText: 'text-white' }; // Green (Romans to Titus)
    if (index >= 56 && index <= 63) return { text: 'text-[#0055a4]', bg: 'bg-[#0055a4]', activeText: 'text-white' }; // Blue (Philemon to 3 John)
    if (index >= 64 && index <= 66) return { text: 'text-[#4b0082]', bg: 'bg-[#4b0082]', activeText: 'text-white' }; // Purple (Jude, Revelation)

    return { text: 'text-[#2b4c7e]', bg: 'bg-[#2b4c7e]', activeText: 'text-white' };
};

const isBookMatch = (bookCode, book) => {
    if (book.short_form && book.short_form.toUpperCase() === bookCode) return true;

    // Some databases use full names like "1st John", "I John", "Song of Songs"
    const nameStr = book.name.toUpperCase().replace(/\s+/g, ''); // keep numbers and letters
    const rawName = book.name.toUpperCase();
    const code = bookCode.toUpperCase();

    if (code === "JDG" && (nameStr.startsWith("JUDG") || nameStr.startsWith("JDG"))) return true;
    if (code === "SOS" && (nameStr.startsWith("SONG") || nameStr.startsWith("CANTICLES") || nameStr.startsWith("SOS"))) return true;
    if (code === "PHP" && (nameStr.startsWith("PHILIP") || nameStr.startsWith("PHP"))) return true;
    if (code === "PHM" && (nameStr.startsWith("PHILEM") || nameStr.startsWith("PHM"))) return true;

    // John Epistles variations
    if (code === "1JN" && (nameStr.startsWith("1JO") || nameStr.startsWith("1STJO") || nameStr.startsWith("IJO") || nameStr.startsWith("1JN"))) return true;
    if (code === "2JN" && (nameStr.startsWith("2JO") || nameStr.startsWith("2NDJO") || nameStr.startsWith("IIJO") || nameStr.startsWith("2JN"))) return true;
    if (code === "3JN" && (nameStr.startsWith("3JO") || nameStr.startsWith("3RDJO") || nameStr.startsWith("IIIJO") || nameStr.startsWith("3JN"))) return true;

    // Standard map fallback
    const map = {
        "1SA": "1SAM", "2SA": "2SAM",
        "1KI": "1KIN", "2KI": "2KIN",
        "1CH": "1CHR", "2CH": "2CHR",
        "1TH": "1THE", "2TH": "2THE",
        "1TI": "1TIM", "2TI": "2TIM",
        "1PE": "1PET", "2PE": "2PET",
        "PSA": "PSALM", "NAM": "NAHUM", "NAH": "NAHUM"
    };

    if (map[code] && nameStr.startsWith(map[code])) return true;

    // Also try matching standard index if IDs are 1-66
    const standardIndex = STANDARD_BOOKS.indexOf(code) + 1;
    if (book.id === standardIndex) return true;

    return nameStr.startsWith(code.replace(/[^A-Z0-9]/g, ''));
};

const StatItem = ({ title, icon, value, color }) => (
    <div className="flex sm:flex-col items-center justify-between sm:justify-center flex-1 py-2 sm:py-3 px-3 sm:px-1">
        <div className="flex sm:flex-col items-center gap-2 sm:gap-0">
            <div className="text-[12px] sm:text-[14px] font-black text-[#0B2149] sm:mb-2 w-10 sm:w-auto text-left sm:text-center [text-shadow:1px_1px_0_#e6d5b8]">{title}</div>
            <i className={`${icon} ${color} text-lg sm:text-3xl sm:mb-2 drop-shadow-[1px_1px_0_rgba(200,200,200,1)]`}></i>
        </div>
        <div className={`${color} font-black text-lg sm:text-xl leading-none truncate text-right sm:text-center [text-shadow:1px_1px_0_#ddd]`}>{value}</div>
    </div>
);

const Shanaz357 = () => {
    const [booksDB, setBooksDB] = useState([]);
    const [chaptersDB, setChaptersDB] = useState([]);
    const [selectedBooks, setSelectedBooks] = useState([]);
    const [activeSegment, setActiveSegment] = useState(1);
    const [enabledSegments, setEnabledSegments] = useState({
        1: true,
        2: true,
        3: true,
        4: true,
        5: false
    });
    const [segmentBooks, setSegmentBooks] = useState({
        1: [],
        2: [],
        3: [],
        4: [],
        5: []
    });
    const [segmentPeriods, setSegmentPeriods] = useState({
        1: 'morning',
        2: 'morning',
        3: 'morning',
        4: 'evening',
        5: 'evening'
    });
    const [showEditSegments, setShowEditSegments] = useState(false);
    const [daysPerWeek, setDaysPerWeek] = useState(5);
    const [selectedWeekdays, setSelectedWeekdays] = useState([1, 2, 3, 4, 5]);
    const [weekdayValidationError, setWeekdayValidationError] = useState('');
    const [rlltDB, setRlltDB] = useState([]);
    const [mdl, setMdl] = useState(5);
    const [fct, setFct] = useState(2);
    const [phs, setPhs] = useState(1);
    const [cycle, setCycle] = useState(5);
    const [isViewing, setIsViewing] = useState(false);
    const [dayValidationError, setDayValidationError] = useState('');
    const [bookValidationError, setBookValidationError] = useState('');

    const [chartStats, setChartStats] = useState(null);
    const [enteredDays, setEnteredDays] = useState('');
    const [userRole, setUserRole] = useState(null);
    const navigate = useNavigate();
    const toast = React.useRef(null);

    useEffect(() => {
        axios.get('http://' + window.location.hostname + ':8000/api/me', { withCredentials: true })
            .then(res => setUserRole(res.data.role))
            .catch(err => console.error("Could not fetch user role", err));

        axios.get('http://' + window.location.hostname + ':8000/api/books', { withCredentials: true })
            .then(res => setBooksDB(res.data))
            .catch(err => console.error(err));

        axios.get('http://' + window.location.hostname + ':8000/api/chapters?limit=3000', { withCredentials: true })
            .then(res => setChaptersDB(res.data))
            .catch(err => console.error(err));

        axios.get('http://' + window.location.hostname + ':8000/api/rllt_lookup', { withCredentials: true })
            .then(res => {
                const data = res.data;
                setRlltDB(data);
                const uniqueModules = [...new Set(data.map(d => d.module))];
                if (uniqueModules.length > 0) {
                    setMdl(Math.max(...uniqueModules)); // Default to highest module like 5
                }
            })
            .catch(err => console.error(err));
    }, []);

    const syncUnionSelectedBooks = (nextSegBooks, nextEnabled = enabledSegments) => {
        const union = [1, 2, 3, 4, 5]
            .filter(s => nextEnabled[s] || (nextSegBooks[s] && nextSegBooks[s].length > 0))
            .flatMap(s => nextSegBooks[s] || []);
        setSelectedBooks([...new Set(union)]);
    };

    const toggleBook = (id) => {
        setChartStats(null); // Clear phase-loaded stats if user interacts manually
        setBookValidationError('');
        const nextEnabled = { ...enabledSegments, [activeSegment]: true };
        setEnabledSegments(nextEnabled);
        setSegmentBooks(prev => {
            const curList = prev[activeSegment] || [];
            const nextList = curList.includes(id)
                ? curList.filter(b => b !== id)
                : [...curList, id];
            const updated = { ...prev, [activeSegment]: nextList };
            syncUnionSelectedBooks(updated, nextEnabled);
            return updated;
        });
    };

    const toggleSegmentEnabled = (segNum) => {
        setBookValidationError('');
        setEnabledSegments(prev => {
            const nextVal = !prev[segNum];
            const enabledCount = [1, 2, 3, 4, 5].filter(s => (s === segNum ? nextVal : prev[s])).length;
            if (enabledCount === 0) return prev;
            const nextEnabled = { ...prev, [segNum]: nextVal };
            syncUnionSelectedBooks(segmentBooks, nextEnabled);
            return nextEnabled;
        });
    };

    const applySegmentCountPreset = (count) => {
        setBookValidationError('');
        const nextEnabled = {
            1: count >= 1,
            2: count >= 2,
            3: count >= 3,
            4: count >= 4,
            5: count >= 5
        };
        setEnabledSegments(nextEnabled);
        if (activeSegment > count) setActiveSegment(count);
        syncUnionSelectedBooks(segmentBooks, nextEnabled);
    };

    const clearSegmentBooks = (segNum) => {
        setChartStats(null);
        setBookValidationError('');
        setSegmentBooks(prev => {
            const updated = { ...prev, [segNum]: [] };
            syncUnionSelectedBooks(updated);
            return updated;
        });
    };

    const setSegmentPeriod = (segNum, period) => {
        setSegmentPeriods(prev => ({ ...prev, [segNum]: period }));
    };

    const toggleSegmentPeriod = (segNum) => {
        setSegmentPeriods(prev => ({
            ...prev,
            [segNum]: prev[segNum] === 'evening' ? 'morning' : 'evening'
        }));
    };

    const handleSelectDaysPerWeek = (count) => {
        const clamped = Math.max(1, Math.min(7, Number(count) || 5));
        setDaysPerWeek(clamped);
        setWeekdayValidationError('');
        setDayValidationError('');
        if ([3, 5, 7].includes(clamped)) setCycle(clamped);
        setSelectedWeekdays(prev => {
            if (prev.length === clamped) return prev;
            if (prev.length > clamped) return getOrderedWeekdays(prev).slice(0, clamped);
            const preset = DEFAULT_WEEKDAY_PRESETS[clamped] || [1, 2, 3, 4, 5];
            const merged = [...prev];
            for (const wd of preset) {
                if (merged.length >= clamped) break;
                if (!merged.includes(wd)) merged.push(wd);
            }
            for (const wd of [1, 2, 3, 4, 5, 6, 0]) {
                if (merged.length >= clamped) break;
                if (!merged.includes(wd)) merged.push(wd);
            }
            return getOrderedWeekdays(merged);
        });
    };

    const handleToggleWeekday = (weekdayId) => {
        setWeekdayValidationError('');
        setSelectedWeekdays(prev => {
            if (prev.includes(weekdayId)) {
                return prev.filter(id => id !== weekdayId);
            }
            if (prev.length >= daysPerWeek) {
                setWeekdayValidationError(`You chose ${daysPerWeek} ${daysPerWeek === 1 ? 'day' : 'days'}/week. Deselect a day first or change Days/Week.`);
                return prev;
            }
            return getOrderedWeekdays([...prev, weekdayId]);
        });
    };

    const getBookTooltip = (book) => {
        return formatBookHoverTooltip(book, chaptersDB);
    };

    const uniqueModules = (() => {
        const unique = [...new Set(rlltDB.map(d => Number(d.module)))];
        if (!unique.includes(Number(mdl))) unique.push(Number(mdl));
        return unique.sort((a, b) => a - b);
    })();

    // Facets start at 2 and go up to 5 (2, 3, 4, 5)
    const availableFacets = [2, 3, 4, 5];

    const availablePhases = (() => {
        let max = 1;
        const unique = [...new Set(rlltDB.filter(d => Number(d.module) === Number(mdl) && Number(d.facet) === Number(fct)).map(d => Number(d.phase)))];
        if (unique.length > 0) max = Math.max(max, ...unique);
        return Array.from({ length: max }, (_, i) => i + 1);
    })();

    // Sync cascading defaults
    useEffect(() => {
        if (availableFacets.length > 0 && !availableFacets.includes(fct)) {
            setFct(2); // Default to starting facet 2
        }
    }, [mdl, availableFacets, fct]);

    useEffect(() => {
        if (availablePhases.length > 0 && !availablePhases.includes(phs)) {
            setPhs(1); // Default to phase 1
        }
    }, [mdl, fct, availablePhases, phs]);

    const currentPhaseData =
        rlltDB.find(d => Number(d.module) === Number(mdl) && Number(d.facet) === Number(fct) && Number(d.phase) === Number(phs)) ||
        rlltDB.find(d => Number(d.module) === Number(mdl) && Number(d.facet) === Number(fct));
    const numberOfDaysForPhase = parseInt(enteredDays, 10) > 0 ? parseInt(enteredDays, 10) : 0;
    const eachPhsDays = numberOfDaysForPhase || (currentPhaseData ? (Number(currentPhaseData.scheduled_value_days) || Number(currentPhaseData.day) || 0) : 0);
    const stats = React.useMemo(() => {
        let bks = selectedBooks.length;
        let chp = 0;
        let vrs = 0;
        let artMins = 0;

        selectedBooks.forEach(bookId => {
            const bChaps = chaptersDB.filter(c => c.book_id === bookId);
            chp += bChaps.length;
            bChaps.forEach(c => {
                vrs += (c.verse_count || 0);
                artMins += (typeof c.art === 'number' ? c.art : parseTime(c.art));
            });
        });

        let formattedArt = '0:00H';
        if (artMins > 0) {
            const h = Math.floor(artMins / 60);
            const m = Math.round(artMins % 60);
            formattedArt = `${h}:${m.toString().padStart(2, '0')}H`;
        }

        return { bks, chp, vrs, art: formattedArt };
    }, [selectedBooks, chaptersDB]);

    const displayStats = chartStats || stats;

    const handleNumberClick = (num) => {
        setDayValidationError('');
        setEnteredDays(prev => {
            if (prev.length < 3) {
                return prev + num.toString();
            }
            return prev;
        });
    };



    const handleIncrement = () => {
        const currIdx = uniqueModules.indexOf(mdl);
        if (currIdx < uniqueModules.length - 1) {
            setMdl(uniqueModules[currIdx + 1]);
            setEnteredDays('');
        }
    };

    const handleDecrement = () => {
        const currIdx = uniqueModules.indexOf(mdl);
        if (currIdx > 0) {
            setMdl(uniqueModules[currIdx - 1]);
            setEnteredDays('');
        }
    };

    const handleFctDec = () => {
        const idx = availableFacets.indexOf(fct);
        if (idx > 0) setFct(availableFacets[idx - 1]);
    };

    const handleFctInc = () => {
        const idx = availableFacets.indexOf(fct);
        if (idx !== -1 && idx < availableFacets.length - 1) setFct(availableFacets[idx + 1]);
    };

    const handlePhsDec = () => {
        const idx = availablePhases.indexOf(phs);
        if (idx > 0) setPhs(availablePhases[idx - 1]);
    };

    const handlePhsInc = () => {
        const idx = availablePhases.indexOf(phs);
        if (idx !== -1 && idx < availablePhases.length - 1) setPhs(availablePhases[idx + 1]);
    };

    const handleViewClick = async (autoPrint = false) => {
        setIsViewing(true);
        try {
            const listRes = await axios.get(`http://${window.location.hostname}:8000/api/charts/list`, { withCredentials: true });
            const existsChart = listRes.data.find(c => Number(c.module) === Number(mdl) && Number(c.facet) === Number(fct) && Number(c.phase) === Number(phs));

            if (existsChart) {
                const isMainChart = existsChart.chart_type === 'Main Chart' || (existsChart.banner_text && existsChart.banner_text.toLowerCase().includes('main chart'));
                const is24x7 = existsChart.chart_type === '24x7 Chart' || (existsChart.banner_text && (existsChart.banner_text.toLowerCase().includes('24/7') || existsChart.banner_text.toLowerCase().includes('24x7')));

                let chartRoute = '357-chart';
                if (is24x7) {
                    chartRoute = 'twenty-four-seven-chart';
                } else if (isMainChart) {
                    chartRoute = 'main-chart';
                }

                const baseRoute = userRole === 'student' ? '/dashboard/student' : '/admin';
                navigate(`${baseRoute}/chart-listing/${chartRoute}`, {
                    state: {
                        preselect: {
                            module: mdl,
                            facet: fct,
                            phase: phs
                        },
                        autoPrint: autoPrint === true
                    }
                });
            } else {
                toast.current?.show({ severity: 'warn', summary: 'Not Found', detail: `No saved chart found for Module ${mdl}, Facet ${fct}, Phase ${phs}. Please create it first.`, life: 4000 });
            }
        } catch (err) {
            toast.current?.show({ severity: 'error', summary: 'Error', detail: 'Could not verify chart existence.', life: 3000 });
        } finally {
            setIsViewing(false);
        }
    };

    const handleSubmit = async () => {
        if (!enteredDays) {
            setDayValidationError('Please enter a day first.');
            return;
        }

        const dVal = parseInt(enteredDays);
        if (dVal > 366) {
            setDayValidationError('Limit Exceeded: Max 366 days.');
            return;
        }
        if (selectedBooks.length === 0) {
            setBookValidationError('Please select at least one book.');
            return;
        }
        setBookValidationError('');

        const validBooks = selectedBooks.map(id => booksDB.find(b => b.id === id)).filter(Boolean);
        const isSpecialProcess = validBooks.some(b => {
            const n = (b.name + " " + (b.short_form || "")).toUpperCase();
            return n.includes("119") || n.includes("DAVID") || n.match(/\b(PSA|PSAM|PSALM|PSALMS)\s*1\b/);
        });

        if (selectedWeekdays.length !== daysPerWeek) {
            setWeekdayValidationError(`Please select exactly ${daysPerWeek} training ${daysPerWeek === 1 ? 'day' : 'days'} for the week.`);
            return;
        }
        setWeekdayValidationError('');

        if (dVal % daysPerWeek !== 0 && dVal % 3 !== 0 && dVal % 5 !== 0 && dVal % 7 !== 0) {
            setDayValidationError(`Invalid: Must be a multiple of ${daysPerWeek} (or 3, 5, 7).`);
            return;
        }
        setDayValidationError('');

        let targetMdl = mdl;
        let targetFct = fct;
        let targetPhs = phs;

        const mod4Match = rlltDB.find(d => Number(d.module) === 4 && Number(d.day) === dVal);
        const mod5Match = rlltDB.find(d => Number(d.module) === 5 && Number(d.day) === dVal);

        let chartLength = dVal || 0;

        if (mod4Match) {
            targetMdl = 4;
        } else if (mod5Match) {
            targetMdl = 5;
        }

        const bannerText = isSpecialProcess ? `24X7 CHART - ${chartLength} DAYS` : `MAIN CHART - ${chartLength} DAYS`;

        const distributeBooks = (booksArr, daysOutCount) => {
            if (!booksArr || !booksArr.length) return Array.from({ length: daysOutCount }, () => null);
            let allChaps = [];
            for (let b of booksArr) {
                const bChaps = chaptersDB.filter(c => c.book_id === b.id).sort((a, b) => a.chapter_number - b.chapter_number);
                bChaps.forEach(c => c._bookAbbr = b.short_form || b.name);
                allChaps = allChaps.concat(bChaps);
            }
            if (!allChaps.length) return Array.from({ length: daysOutCount }, () => null);

            // Looping logic for books that don't have enough chapters to fill the days
            if (allChaps.length < daysOutCount) {
                const daysOut = [];
                for (let day = 0; day < daysOutCount; day++) {
                    const c = allChaps[day % allChaps.length];
                    const portionStr = `${c._bookAbbr} ${c.chapter_number}`;
                    const segART = typeof c.art === 'number' ? c.art : parseTime(c.art);
                    let timeStr = "";
                    const h = Math.floor(segART / 60);
                    const m = Math.round(segART % 60);
                    if (h > 0 && m > 0) timeStr = `${h}h.${m}m`;
                    else if (h > 0) timeStr = `${h}h`;
                    else timeStr = `${m}m`;

                    daysOut.push({
                        portion: portionStr,
                        time: segART,
                        timeStr: timeStr,
                        timeFloat: segART,
                        chapCount: 1,
                        verseCount: c.verse_count || 0
                    });
                }
                return daysOut;
            }

            let cum = [], sum = 0;
            for (let c of allChaps) {
                sum += (typeof c.art === 'number' ? c.art : parseTime(c.art));
                cum.push(sum);
            }
            const totalART = sum;
            const daysOut = [];
            let lastChapterIndex = -1;
            let overflowDayIndex = 0;

            for (let day = 1; day <= daysOutCount; day++) {
                const target = (day / daysOutCount) * totalART;
                let bestIdx = lastChapterIndex;
                let minDiffLocal = Infinity;
                for (let i = lastChapterIndex + 1; i < allChaps.length; i++) {
                    const diff = Math.abs(cum[i] - target);
                    if (diff <= minDiffLocal) { minDiffLocal = diff; bestIdx = i; } else break;
                }
                if (day === daysOutCount) bestIdx = allChaps.length - 1;

                if (bestIdx > lastChapterIndex) {
                    let portionStr = "";
                    const segments = [];
                    let currentBook = allChaps[lastChapterIndex + 1]._bookAbbr;
                    let currentStartCh = allChaps[lastChapterIndex + 1].chapter_number;
                    let currentEndCh = currentStartCh;

                    for (let i = lastChapterIndex + 2; i <= bestIdx; i++) {
                        const c = allChaps[i];
                        if (c._bookAbbr === currentBook) {
                            currentEndCh = c.chapter_number;
                        } else {
                            segments.push(currentStartCh === currentEndCh ? `${currentBook} ${currentStartCh}` : `${currentBook} ${currentStartCh}-${currentEndCh}`);
                            currentBook = c._bookAbbr;
                            currentStartCh = c.chapter_number;
                            currentEndCh = c.chapter_number;
                        }
                    }
                    segments.push(currentStartCh === currentEndCh ? `${currentBook} ${currentStartCh}` : `${currentBook} ${currentStartCh}-${currentEndCh}`);
                    portionStr = segments.join(', ');

                    const segART = cum[bestIdx] - (lastChapterIndex >= 0 ? cum[lastChapterIndex] : 0);
                    let vs = 0;
                    for (let i = lastChapterIndex + 1; i <= bestIdx; i++) vs += (allChaps[i].verse_count || 0);

                    let timeStr = "";
                    const h = Math.floor(segART / 60);
                    const m = Math.round(segART % 60);
                    if (h > 0 && m > 0) timeStr = `${h}h.${m}m`;
                    else if (h > 0) timeStr = `${h}h`;
                    else timeStr = `${m}m`;

                    daysOut.push({ portion: portionStr, time: segART, timeStr: timeStr, timeFloat: segART, chapCount: (bestIdx - lastChapterIndex), verseCount: vs });
                    lastChapterIndex = bestIdx;
                } else {
                    const c = allChaps[overflowDayIndex % allChaps.length];
                    const portionStr = `${c._bookAbbr} ${c.chapter_number}`;
                    const segART = typeof c.art === 'number' ? c.art : parseTime(c.art);
                    let timeStr = "";
                    const h = Math.floor(segART / 60);
                    const m = Math.round(segART % 60);
                    if (h > 0 && m > 0) timeStr = `${h}h.${m}m`;
                    else if (h > 0) timeStr = `${h}h`;
                    else timeStr = `${m}m`;

                    daysOut.push({ portion: portionStr, time: segART, timeStr: timeStr, timeFloat: segART, chapCount: 1, verseCount: c.verse_count || 0 });
                    overflowDayIndex++;
                }
            }
            return daysOut;
        };

        const is24x7Format = isSpecialProcess;
        const isMainChart = !isSpecialProcess;
        const activeSegNums = [1, 2, 3, 4, 5].filter(
            s => enabledSegments[s] || (segmentBooks[s] && segmentBooks[s].length > 0)
        );
        const nonEmptySegNums = [1, 2, 3, 4, 5].filter(s => (segmentBooks[s] || []).length > 0);
        const use5Segments = is24x7Format || activeSegNums.some(s => s >= 4);
        const daysPerChunk = daysPerWeek;

        let seg1Books = [];
        let seg2Books = [];
        let seg3Books = [];
        let seg4Books = [];
        let seg5Books = [];

        if (nonEmptySegNums.length > 1) {
            seg1Books = (segmentBooks[1] || []).map(id => booksDB.find(b => b.id === id)).filter(Boolean);
            seg2Books = (segmentBooks[2] || []).map(id => booksDB.find(b => b.id === id)).filter(Boolean);
            seg3Books = (segmentBooks[3] || []).map(id => booksDB.find(b => b.id === id)).filter(Boolean);
            seg4Books = use5Segments ? (segmentBooks[4] || []).map(id => booksDB.find(b => b.id === id)).filter(Boolean) : [];
            seg5Books = use5Segments ? (segmentBooks[5] || []).map(id => booksDB.find(b => b.id === id)).filter(Boolean) : [];
        } else {
            seg1Books = validBooks.slice(0, 1);
            seg2Books = validBooks.slice(1, 2);
            seg3Books = use5Segments ? validBooks.slice(2, 3) : validBooks.slice(2);
            seg4Books = use5Segments ? validBooks.slice(3, 4) : [];
            seg5Books = use5Segments ? validBooks.slice(4) : [];
        }

        const newChunks = [];
        const scheduledDates = generateScheduledDates(new Date(), selectedWeekdays, chartLength);
        const weekdayInitials = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

        const dist1 = distributeBooks(seg1Books, chartLength);
        const dist2 = distributeBooks(seg2Books, chartLength);
        const dist3 = distributeBooks(seg3Books, chartLength);
        const dist4 = use5Segments ? distributeBooks(seg4Books, chartLength) : [];
        const dist5 = use5Segments ? distributeBooks(seg5Books, chartLength) : [];

        const numChunks = Math.ceil(chartLength / daysPerChunk);
        let dayCounter = 1;

        for (let c = 0; c < numChunks; c++) {
            const chunkDays = [];
            for (let d = 0; d < daysPerChunk; d++) {
                if (dayCounter > chartLength) break;
                const dIndex = dayCounter - 1;

                const bd1 = dist1[dIndex] || { portion: '', timeStr: '', timeFloat: 0, chapCount: 0, verseCount: 0 };
                const bd2 = dist2[dIndex] || { portion: '', timeStr: '', timeFloat: 0, chapCount: 0, verseCount: 0 };
                const bd3 = dist3[dIndex] || { portion: '', timeStr: '', timeFloat: 0, chapCount: 0, verseCount: 0 };
                const bd4 = use5Segments ? (dist4[dIndex] || { portion: '', timeStr: '', timeFloat: 0, chapCount: 0, verseCount: 0 }) : null;
                const bd5 = use5Segments ? (dist5[dIndex] || { portion: '', timeStr: '', timeFloat: 0, chapCount: 0, verseCount: 0 }) : null;

                const totChap = bd1.chapCount + bd2.chapCount + bd3.chapCount + (use5Segments ? bd4.chapCount + bd5.chapCount : 0);
                const totVerse = bd1.verseCount + bd2.verseCount + bd3.verseCount + (use5Segments ? bd4.verseCount + bd5.verseCount : 0);
                const totArtFloat = (bd1.timeFloat || 0) + (bd2.timeFloat || 0) + (bd3.timeFloat || 0) + (use5Segments ? (bd4.timeFloat || 0) + (bd5.timeFloat || 0) : 0);

                let totArtStr = "";
                if (totArtFloat > 0) {
                    const h = Math.floor(totArtFloat / 60);
                    const m = Math.round(totArtFloat % 60);
                    if (h > 0 && m > 0) totArtStr = `${h}h.${m}m`;
                    else if (h > 0) totArtStr = `${h}h`;
                    else totArtStr = `${m}m`;
                }

                const rowDate = scheduledDates[dIndex];
                const dayObj = {
                    id: dayCounter,
                    day: dayCounter,
                    dateLabel: rowDate ? `${rowDate.getDate()}-${weekdayInitials[rowDate.getDay()]}` : '',
                    isoDate: rowDate ? formatIsoDate(rowDate) : undefined,
                    weekdayIndex: rowDate ? rowDate.getDay() : undefined,
                    m1b: bd1.portion,
                    m1t: bd1.timeStr,
                    m2b: bd2.portion,
                    m2t: bd2.timeStr,
                    m3b: bd3.portion,
                    m3t: bd3.timeStr,
                    chap: totChap,
                    verse: totVerse,
                    art: totArtStr,
                    yes: false
                };

                if (use5Segments) {
                    dayObj.m4b = bd4.portion;
                    dayObj.m4t = bd4.timeStr;
                    dayObj.m5b = bd5.portion;
                    dayObj.m5t = bd5.timeStr;
                }

                chunkDays.push(dayObj);

                dayCounter++;
            }
            if (chunkDays.length > 0) {
                const maxPhases = availablePhases.length;
                const phaseStr = isMainChart ? `PHASE - 1/1` : `MDL ${targetMdl}: FCT ${targetFct}: PHS - ${targetPhs}/${maxPhases}`;

                const chunkObj = {
                    id: `chunk_${c + 1}`,
                    team: `TEAM -${c + 1}`,
                    phase: phaseStr,
                    promiseLabel: "GOD'S PROMISES :",
                    promises: "ENTER GOD'S PROMISSES HERE",
                    promiseInput: "",
                    selectedWeekdays: [...selectedWeekdays],
                    daysPerWeek,
                    segmentPeriods: { ...segmentPeriods },
                    activeSegmentNums: [...activeSegNums],
                    h1: chunkDays[0]?.m1b ? chunkDays[0].m1b.replace(/[0-9\-].*/, '').trim() : "",
                    h2: chunkDays[0]?.m2b ? chunkDays[0].m2b.replace(/[0-9\-].*/, '').trim() : "",
                    h3: chunkDays[0]?.m3b ? chunkDays[0].m3b.replace(/[0-9\-].*/, '').trim() : "",
                    days: chunkDays
                };

                if (use5Segments) {
                    chunkObj.h4 = chunkDays[0]?.m4b ? chunkDays[0].m4b.replace(/[0-9\-].*/, '').trim() : "";
                    chunkObj.h5 = chunkDays[0]?.m5b ? chunkDays[0].m5b.replace(/[0-9\-].*/, '').trim() : "";
                }

                newChunks.push(chunkObj);
            }
        }

        const formData = new FormData();
        formData.append("module", targetMdl);
        formData.append("facet", targetFct);
        formData.append("phase", targetPhs);
        formData.append("banner_text", bannerText);
        formData.append("chart_type", isSpecialProcess ? "24x7 Chart" : "Main Chart");
        formData.append("t_label", "T");
        formData.append("date", new Date().toLocaleDateString('en-GB').replace(/\//g, '-'));
        formData.append("time", new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        formData.append("state_payload", JSON.stringify(newChunks));

        try {
            await axios.post(`http://${window.location.hostname}:8000/api/charts/sync`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                withCredentials: true
            });

            // Update the RLLT lookup table with chosen book metrics
            const matchingLookup = rlltDB.find(d => Number(d.module) === Number(targetMdl) && Number(d.facet) === Number(targetFct) && Number(d.phase) === Number(targetPhs));

            if (Number(targetMdl) === 5 && ['super_admin', 'admin'].includes(userRole)) {
                let ot_count = 0;
                let nt_count = 0;
                let total_chp = 0;
                let total_ver = 0;
                let total_art = 0;

                validBooks.forEach(b => {
                    if (b.book_type && (b.book_type === 'OT' || b.book_type.toLowerCase().includes('old'))) {
                        ot_count++;
                    } else if (b.book_type && (b.book_type === 'NT' || b.book_type.toLowerCase().includes('new'))) {
                        nt_count++;
                    } else {
                        if (b.id <= 39) ot_count++;
                        else nt_count++;
                    }

                    total_art += (Number(b.total_art) || 0);

                    const bChaps = chaptersDB.filter(c => c.book_id === b.id);
                    total_chp += bChaps.length;
                    bChaps.forEach(c => total_ver += (c.verse_count || 0));
                });

                const rlltPayload = {
                    day: chartLength,
                    ot_bks: String(ot_count),
                    nt_bks: String(nt_count),
                    chp: total_chp,
                    ver: total_ver,
                    art: String(Math.round(total_art)),
                    pro: "1",
                    psa: "1",
                    ppl: String(chartLength)
                };

                try {
                    if (matchingLookup && matchingLookup.id) {
                        await axios.put(`http://${window.location.hostname}:8000/api/rllt_lookup/${matchingLookup.id}`, rlltPayload, { withCredentials: true });
                    } else {
                        // Create a new lookup entry if one does not exist for this combination
                        const createPayload = {
                            ...rlltPayload,
                            module: Number(targetMdl),
                            facet: Number(targetFct),
                            phase: Number(targetPhs),
                            we5: "5",
                            scheduled_value_days: chartLength
                        };
                        await axios.post(`http://${window.location.hostname}:8000/api/rllt_lookup/`, createPayload, { withCredentials: true });
                    }
                } catch (putErr) {
                    console.error("Failed to update/create RLLT lookup", putErr);
                }
            }

            toast.current?.show({ severity: 'success', summary: 'Success', detail: 'Chart Automated Successfully!', life: 2000 });
            setTimeout(() => {
                if (isSpecialProcess) {
                    navigate(`/admin/twenty-four-seven-chart?editMod=${targetMdl}&editFct=${targetFct}&editPhs=${targetPhs}`);
                } else {
                    navigate(`/admin/charts?editMod=${targetMdl}&editFct=${targetFct}&editPhs=${targetPhs}`);
                }
            }, 1000);
        } catch (err) {
            toast.current?.show({ severity: 'error', summary: 'Error', detail: 'Failed to generate chart or update RLLT data', life: 3000 });
        }
    };

    const renderBooks = (startIndex, endIndex) => {
        return STANDARD_BOOKS.slice(startIndex, endIndex).map((bookCode, idx) => {
            const actualIndex = startIndex + idx;
            const colors = getBookColorConfig(actualIndex);

            // Find the matching book in booksDB using the robust matcher
            const book = booksDB.find(b => isBookMatch(bookCode, b));

            const curSegList = segmentBooks[activeSegment] || [];
            const isSelectedInActive = book ? curSegList.includes(book.id) : false;
            const assignedSegNums = book
                ? [1, 2, 3, 4, 5].filter(s => (enabledSegments[s] || (segmentBooks[s] && segmentBooks[s].length > 0)) && (segmentBooks[s] || []).includes(book.id))
                : [];
            const isSelectedInOtherSeg = !isSelectedInActive && assignedSegNums.length > 0;
            const isSelected = showEditSegments ? isSelectedInActive : (book ? selectedBooks.includes(book.id) : false);

            return (
                <div
                    key={bookCode}
                    className={`book-tooltip-item relative border rounded-[5px] flex items-center justify-center py-2 text-center text-xs sm:text-sm font-bold font-serif tracking-widest cursor-pointer shadow-md transition-all w-[calc(25%-0.5rem)] sm:w-[calc(20%-0.5rem)] ${
                        isSelected
                            ? `${colors.bg} ${colors.activeText} border-[#d3c09b] shadow-inner`
                            : isSelectedInOtherSeg
                                ? `bg-[#efe4cc] hover:bg-[#e5d5b5] ${colors.text} border-[#0B2149] ring-1 ring-[#0B2149]/40`
                                : `bg-[#fbf6ec] hover:bg-[#f0e4cd] ${colors.text} border-[#d3c09b]`
                    }`}
                    onClick={() => book && toggleBook(book.id)}
                    data-pr-tooltip={book ? getBookTooltip(book) : ''}
                >
                    <span>{bookCode}</span>
                    {showEditSegments && assignedSegNums.length > 0 && (
                        <span className="absolute -top-1.5 -right-1 px-1 py-0 rounded text-[9px] font-sans font-black bg-[#0B2149] text-[#ffd700] shadow">
                            {assignedSegNums.map(s => `S${s}`).join(',')}
                        </span>
                    )}
                </div>
            );
        });
    };

    return (
        <div className="min-h-screen bg-white p-2 sm:p-8 flex justify-center items-start font-sans">
            <Toast ref={toast} />
            <InstantBookTooltip targetSelector=".book-tooltip-item" />
            <div className="bg-[#fcf8ef] rounded-[20px] w-full max-w-[650px] pt-4 px-4 pb-2 sm:pt-8 sm:px-8 sm:pb-3 gold-3d-border relative mt-4 sm:mt-0 mb-8 sm:mb-0">
                {/* Decorative dots in corners */}
                <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-[#d3c09b]"></div>
                <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#d3c09b]"></div>
                <div className="absolute bottom-1.5 left-2 w-1.5 h-1.5 rounded-full bg-[#d3c09b]"></div>
                <div className="absolute bottom-1.5 right-2 w-1.5 h-1.5 rounded-full bg-[#d3c09b]"></div>

                {/* Header Section */}
                <div className="text-center mb-4">
                    <div className="flex justify-center items-center gap-1 mb-1">
                        <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                        <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                        <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                    </div>
                    <p className="text-[#8c7355] italic text-sm font-bold font-serif [text-shadow:1px_1px_0_#e6d5b8,2px_2px_0_#d3c09b]">Unlocking Transformation Through</p>
                    <div className="flex items-center justify-center gap-2 my-2">
                        <div className="h-[2px] bg-[#d3c09b] w-12 shadow-[1px_1px_0_#e6d5b8]"></div>
                        <span className="text-[11px] text-[#555] font-black tracking-[0.2em] [text-shadow:1px_1px_0_#ccc,2px_2px_0_#aaa]">THE WORD</span>
                        <div className="h-[2px] bg-[#d3c09b] w-12 shadow-[1px_1px_0_#e6d5b8]"></div>
                    </div>
                    <h1 className="text-5xl text-[#0B2149]  tracking-wider mt-1 mb-2 [text-shadow:1px_1px_0_#ccc,2px_2px_0_#aaa,3px_3px_0_#888,4px_4px_0_#666]" style={{ fontFamily: "'Algerian', serif" }}>SHANAZ 357</h1>
                    <div className="flex items-center justify-center">
                        <span className="text-[#d3c09b] text-lg leading-none">✧</span>
                    </div>
                </div>

                <div className="px-1">
                    {/* Stats Section */}
                    <div className="flex flex-col sm:flex-row justify-between calc-border-4 rounded-lg mb-4 bg-[#fdfbf6] overflow-hidden py-1">
                        <StatItem title="BKS" icon="pi pi-book" value={displayStats.bks} color="text-[#1976d2]" />
                        <div className="w-full h-[2px] sm:w-[2px] sm:h-auto border-t border-t-[#c7a96b] border-b border-b-white sm:border-t-0 sm:border-b-0 sm:border-l sm:border-l-[#c7a96b] sm:border-r sm:border-r-white my-0 sm:my-1"></div>
                        <StatItem title="CHP" icon="pi pi-file" value={displayStats.chp} color="text-[#388e3c]" />
                        <div className="w-full h-[2px] sm:w-[2px] sm:h-auto border-t border-t-[#c7a96b] border-b border-b-white sm:border-t-0 sm:border-b-0 sm:border-l sm:border-l-[#c7a96b] sm:border-r sm:border-r-white my-0 sm:my-1"></div>
                        <StatItem title="VRS" icon="pi pi-crown" value={displayStats.vrs} color="text-[#f57c00]" />
                        <div className="w-full h-[2px] sm:w-[2px] sm:h-auto border-t border-t-[#c7a96b] border-b border-b-white sm:border-t-0 sm:border-b-0 sm:border-l sm:border-l-[#c7a96b] sm:border-r sm:border-r-white my-0 sm:my-1"></div>
                        <StatItem title="ART" icon="pi pi-clock" value={displayStats.art} color="text-[#7b1fa2]" />
                        <div className="w-full h-[2px] sm:w-[2px] sm:h-auto border-t border-t-[#c7a96b] border-b border-b-white sm:border-t-0 sm:border-b-0 sm:border-l sm:border-l-[#c7a96b] sm:border-r sm:border-r-white my-0 sm:my-1"></div>
                        <StatItem title="DAYS" icon="pi pi-calendar" value={eachPhsDays || 0} color="text-[#d32f2f]" />
                    </div>

                    <style>{`
                        .scrollbar-hide::-webkit-scrollbar { display: none; }
                        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
                        .calc-border-4 {
                            border: 2px solid #e8dcb9;
                            box-shadow: 
                                inset 1px 1px 0px 1px #ffffff,
                                inset -1px -1px 0px 1px #c7a96b,
                                0 0 0 1px #69512a,
                                1px 1px 0px 1px #4a381c;
                        }
                        .gold-3d-border {
                            border: 3px solid #ffeba1;
                            box-shadow: 
                                inset 0 0 10px rgba(0,0,0,0.1),
                                0 0 0 2px #c0952b,
                                0 0 0 5px #fcedb0,
                                0 0 0 8px #9c7316,
                                0 0 0 11px #e2c158,
                                0 0 0 12px #594006,
                                12px 12px 30px rgba(0,0,0,0.4);
                        }
                    `}</style>

                    {/* Books Grid */}
                    {(() => {
                        const otBookIds = STANDARD_BOOKS.slice(0, 39)
                            .map(code => booksDB.find(b => isBookMatch(code, b))?.id)
                            .filter(Boolean);
                        const ntBookIds = STANDARD_BOOKS.slice(39, 66)
                            .map(code => booksDB.find(b => isBookMatch(code, b))?.id)
                            .filter(Boolean);
                        const allBookIds = [...new Set([...otBookIds, ...ntBookIds])];

                        const curSegBooks = segmentBooks[activeSegment] || [];
                        const isAllOtSelected = otBookIds.length > 0 && otBookIds.every(id => curSegBooks.includes(id));
                        const isAllNtSelected = ntBookIds.length > 0 && ntBookIds.every(id => curSegBooks.includes(id));
                        const isAllBooksSelected = allBookIds.length > 0 && allBookIds.every(id => curSegBooks.includes(id));
                        const selectedStandardCount = allBookIds.filter(id => selectedBooks.includes(id)).length;

                        const toggleAllBooks = () => {
                            setChartStats(null);
                            setBookValidationError('');
                            const nextEnabled = { ...enabledSegments, [activeSegment]: true };
                            setEnabledSegments(nextEnabled);
                            setSegmentBooks(prev => {
                                const cur = prev[activeSegment] || [];
                                const next = isAllBooksSelected
                                    ? cur.filter(id => !allBookIds.includes(id))
                                    : [...new Set([...cur, ...allBookIds])];
                                const updated = { ...prev, [activeSegment]: next };
                                syncUnionSelectedBooks(updated, nextEnabled);
                                return updated;
                            });
                        };

                        const toggleOtBooks = () => {
                            setChartStats(null);
                            setBookValidationError('');
                            const nextEnabled = { ...enabledSegments, [activeSegment]: true };
                            setEnabledSegments(nextEnabled);
                            setSegmentBooks(prev => {
                                const cur = prev[activeSegment] || [];
                                const next = isAllOtSelected
                                    ? cur.filter(id => !otBookIds.includes(id))
                                    : [...new Set([...cur, ...otBookIds])];
                                const updated = { ...prev, [activeSegment]: next };
                                syncUnionSelectedBooks(updated, nextEnabled);
                                return updated;
                            });
                        };

                        const toggleNtBooks = () => {
                            setChartStats(null);
                            setBookValidationError('');
                            const nextEnabled = { ...enabledSegments, [activeSegment]: true };
                            setEnabledSegments(nextEnabled);
                            setSegmentBooks(prev => {
                                const cur = prev[activeSegment] || [];
                                const next = isAllNtSelected
                                    ? cur.filter(id => !ntBookIds.includes(id))
                                    : [...new Set([...cur, ...ntBookIds])];
                                const updated = { ...prev, [activeSegment]: next };
                                syncUnionSelectedBooks(updated, nextEnabled);
                                return updated;
                            });
                        };

                        return (
                            <div className="calc-border-4 rounded-lg overflow-hidden flex flex-col mb-4">
                                {/* 5 Book Segments Selection Bar */}
                                <BookSegmentsBar
                                    theme="parchment"
                                    activeSegment={activeSegment}
                                    setActiveSegment={setActiveSegment}
                                    enabledSegments={enabledSegments}
                                    setEnabledSegments={setEnabledSegments}
                                    segmentBooks={segmentBooks}
                                    segmentPeriods={segmentPeriods}
                                    showEditSegments={showEditSegments}
                                    setShowEditSegments={setShowEditSegments}
                                    toggleSegmentEnabled={toggleSegmentEnabled}
                                    applySegmentCountPreset={applySegmentCountPreset}
                                    clearSegmentBooks={clearSegmentBooks}
                                    setSegmentPeriod={setSegmentPeriod}
                                    toggleSegmentPeriod={toggleSegmentPeriod}
                                />

                                {/* All the Books Top Checkbox Bar */}
                                <div
                                    onClick={toggleAllBooks}
                                    className="bg-[#f7eedc] hover:bg-[#efe0c4] cursor-pointer px-3 py-1.5 flex items-center justify-between border-b-2 border-[#c7a96b] transition-colors select-none"
                                >
                                    <label
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-black text-[#0B2149] tracking-wider uppercase"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isAllBooksSelected}
                                            onChange={toggleAllBooks}
                                            className="w-4 h-4 accent-[#0B2149] rounded cursor-pointer"
                                        />
                                        <span>{showEditSegments ? `All the Books (SEG ${activeSegment})` : 'All the Books'}</span>
                                    </label>
                                    <span className="text-[11px] font-bold text-[#69512a]">
                                        {showEditSegments
                                            ? `SEG ${activeSegment}: ${curSegBooks.filter(id => allBookIds.includes(id)).length} / ${allBookIds.length || 66} • Total: ${selectedStandardCount} Bks`
                                            : `${selectedStandardCount} / ${allBookIds.length || 66} Selected`}
                                    </span>
                                </div>

                                <div className="overflow-y-auto max-h-[225px] scrollbar-hide bg-[#fcf8ef]">
                                    {/* Old Testament Section */}
                                    <div>
                                        <div
                                            onClick={toggleOtBooks}
                                            title="Click to select/deselect all Old Testament books"
                                            className="sticky top-0 bg-[#0B2149] hover:bg-[#132f63] cursor-pointer text-white py-1.5 flex items-center justify-center relative border-b-[3px] border-[#c7a96b] z-10 transition-colors select-none"
                                        >
                                            <div className="absolute left-3 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={isAllOtSelected}
                                                    onChange={toggleOtBooks}
                                                    title="Select all Old Testament books"
                                                    className="w-3.5 h-3.5 accent-[#d3c09b] rounded cursor-pointer"
                                                />
                                            </div>
                                            <div className="h-px bg-[#d3c09b] w-8 mx-2"></div>
                                            <div className="text-sm tracking-widest text-[#fdfbf6] [text-shadow:1px_1px_0_#000,2px_2px_0_#000,3px_3px_0_#000,4px_4px_3px_rgba(0,0,0,0.5)]" style={{ fontFamily: "'Algerian', serif" }}>OLD TESTAMENT</div>
                                            <div className="h-px bg-[#d3c09b] w-8 mx-2"></div>
                                            <div className="absolute right-3 text-[#d3c09b] text-[10px]">❖</div>
                                        </div>
                                        <div className="p-3 flex flex-wrap justify-center gap-2">
                                            {booksDB.length > 0 && renderBooks(0, 39)}
                                        </div>
                                    </div>

                                    {/* New Testament Section */}
                                    <div>
                                        <div
                                            onClick={toggleNtBooks}
                                            title="Click to select/deselect all New Testament books"
                                            className="sticky top-0 bg-[#0B2149] hover:bg-[#132f63] cursor-pointer text-white py-1.5 flex items-center justify-center relative border-y-[3px] border-[#c7a96b] z-10 transition-colors select-none"
                                        >
                                            <div className="absolute left-3 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={isAllNtSelected}
                                                    onChange={toggleNtBooks}
                                                    title="Select all New Testament books"
                                                    className="w-3.5 h-3.5 accent-[#d3c09b] rounded cursor-pointer"
                                                />
                                            </div>
                                            <div className="h-px bg-[#d3c09b] w-6 mx-2"></div>
                                            <div className="text-xs tracking-widest text-[#fdfbf6] [text-shadow:1px_1px_0_#000,2px_2px_0_#000,3px_3px_0_#000,4px_4px_3px_rgba(0,0,0,0.5)]" style={{ fontFamily: "'Algerian', serif" }}>NEW TESTAMENT</div>
                                            <div className="h-px bg-[#d3c09b] w-6 mx-2"></div>
                                            <div className="absolute right-3 text-[#d3c09b] text-[10px]">❖</div>
                                        </div>
                                        <div className="p-3 flex flex-wrap justify-center gap-2">
                                            {booksDB.length > 0 && renderBooks(39, 66)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })()}

                    {/* Middle Input Section */}
                    <div className="calc-border-4 rounded-lg p-2 bg-[#fdfbf6] mb-4">
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 min-h-[4.5rem]">
                            {(() => {
                                const p119Book = booksDB.find(b => b.name.includes('119') || (b.short_form && b.short_form.includes('119')));
                                const p119Selected = p119Book && selectedBooks.includes(p119Book.id);

                                const p75Book = booksDB.find(b => b.name.toUpperCase().includes('DAVID') || b.name.includes('75'));
                                const p75Selected = p75Book && selectedBooks.includes(p75Book.id);

                                return (
                                    <>
                                        <div
                                            className={`book-tooltip-item flex-1 rounded-[4px] flex sm:flex-col items-center justify-center gap-1 sm:gap-0 text-center py-2 sm:py-0 text-xs sm:text-sm font-black uppercase cursor-pointer transition-all ${p119Selected
                                                ? 'bg-[#007020] text-white border-transparent shadow-[inset_3px_3px_5px_rgba(0,0,0,0.5),inset_-1px_-1px_2px_rgba(255,255,255,0.2)]'
                                                : 'bg-[#f0f7f0] text-[#2e4d2e] border border-[#557855] hover:bg-[#e2efe2] shadow-[inset_2px_2px_0px_#ffffff,inset_-2px_-2px_0px_#b5ccb5]'
                                                }`}
                                            onClick={() => p119Book && toggleBook(p119Book.id)}
                                            data-pr-tooltip={p119Book ? getBookTooltip(p119Book) : 'Book Not Found'}
                                        >
                                            <span className="[text-shadow:1px_1px_0_#fff]">PSALMS</span><span className="hidden sm:inline"> </span><span className="[text-shadow:1px_1px_0_#fff]">CHP 119</span>
                                        </div>
                                        <div className="flex-[1.5] border border-[#a48654] bg-[#fdfbf6] rounded-[4px] flex justify-evenly items-center px-1 py-2 sm:py-0 shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#e8dcb9]">
                                            <button onClick={() => handleSelectDaysPerWeek(3)} className="font-bold text-xs sm:text-sm transition-colors flex items-center gap-1">
                                                <span className="text-[#c00000] text-lg sm:text-xl font-black [text-shadow:1px_1px_0_#ffcccc]">3</span>
                                                <span className={daysPerWeek === 3 ? 'text-[#0B2149] font-black [text-shadow:1px_1px_0_#ddd]' : 'text-[#888] font-bold hover:text-gray-600'}>DAYS</span>
                                            </button>
                                            <div className="h-6 sm:h-8 w-[2px] border-l border-l-[#c7a96b] border-r border-r-white"></div>
                                            <button onClick={() => handleSelectDaysPerWeek(5)} className="font-bold text-xs sm:text-sm transition-colors flex items-center gap-1">
                                                <span className="text-[#c00000] text-lg sm:text-xl font-black [text-shadow:1px_1px_0_#ffcccc]">5</span>
                                                <span className={daysPerWeek === 5 ? 'text-[#0B2149] font-black [text-shadow:1px_1px_0_#ddd]' : 'text-[#888] font-bold hover:text-gray-600'}>DAYS</span>
                                            </button>
                                            <div className="h-6 sm:h-8 w-[2px] border-l border-l-[#c7a96b] border-r border-r-white"></div>
                                            <button onClick={() => handleSelectDaysPerWeek(7)} className="font-bold text-xs sm:text-sm transition-colors flex items-center gap-1">
                                                <span className="text-[#c00000] text-lg sm:text-xl font-black [text-shadow:1px_1px_0_#ffcccc]">7</span>
                                                <span className={daysPerWeek === 7 ? 'text-[#0B2149] font-black [text-shadow:1px_1px_0_#ddd]' : 'text-[#888] font-bold hover:text-gray-600'}>DAYS</span>
                                            </button>
                                        </div>
                                        <div
                                            className={`book-tooltip-item flex-1 rounded-[4px] flex sm:flex-col items-center justify-center gap-1 sm:gap-0 text-center py-2 sm:py-0 text-xs sm:text-sm font-black uppercase cursor-pointer transition-all ${p75Selected
                                                ? 'bg-[#007020] text-white border-transparent shadow-[inset_3px_3px_5px_rgba(0,0,0,0.5),inset_-1px_-1px_2px_rgba(255,255,255,0.2)]'
                                                : 'bg-[#f0f7f0] text-[#2e4d2e] border border-[#557855] hover:bg-[#e2efe2] shadow-[inset_2px_2px_0px_#ffffff,inset_-2px_-2px_0px_#b5ccb5]'
                                                }`}
                                            onClick={() => p75Book && toggleBook(p75Book.id)}
                                            data-pr-tooltip={p75Book ? getBookTooltip(p75Book) : 'Book Not Found'}
                                        >
                                            <span className="[text-shadow:1px_1px_0_#fff]">PSA OF DAVID</span><span className="hidden sm:inline"> </span><span className="[text-shadow:1px_1px_0_#fff]">75 CHP</span>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>

                    {/* Weekly Training Days Selector */}
                    <WeeklyTrainingDaysPanel
                        theme="parchment"
                        daysPerWeek={daysPerWeek}
                        selectedWeekdays={selectedWeekdays}
                        weekdayValidationError={weekdayValidationError}
                        setWeekdayValidationError={setWeekdayValidationError}
                        onSelectDaysPerWeek={handleSelectDaysPerWeek}
                        onToggleWeekday={handleToggleWeekday}
                        onClearWeekdays={() => {
                            setSelectedWeekdays([]);
                            setWeekdayValidationError('');
                        }}
                    />

                    {/* Numbers Card */}
                    <div className="calc-border-4 rounded-lg p-3 bg-[#fdfbf6] shadow-sm mb-4 relative">
                        {dayValidationError && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white text-red-600 border border-red-500 font-bold px-2 py-1 rounded shadow-lg text-[10px] z-50 whitespace-nowrap animate-bounce flex items-center gap-1">
                                <span>{dayValidationError}</span>
                                <i className="pi pi-times ml-1 cursor-pointer" onClick={() => { setDayValidationError(''); setEnteredDays(''); }}></i>
                            </div>
                        )}
                        {bookValidationError && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white text-red-600 border border-red-500 font-bold px-2 py-1 rounded shadow-lg text-[10px] z-50 whitespace-nowrap animate-bounce flex items-center gap-1">
                                <span>{bookValidationError}</span>
                                <i className="pi pi-times ml-1 cursor-pointer" onClick={() => setBookValidationError('')}></i>
                            </div>
                        )}

                        <div className="flex justify-between items-center px-4 mb-3">
                            <button
                                onClick={() => { setEnteredDays(''); setSelectedBooks([]); setSegmentBooks({ 1: [], 2: [], 3: [], 4: [], 5: [] }); setChartStats(null); setDayValidationError(''); setBookValidationError(''); setWeekdayValidationError(''); }}
                                className="w-6 h-6 rounded-full border border-[#9c2929] text-[#9c2929] flex items-center justify-center bg-white hover:bg-[#fff0f0] transition-all shadow-[inset_1px_1px_0_#ffffff,inset_-1px_-1px_0_#e5b3b3] active:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.3),inset_-1px_-1px_1px_rgba(255,255,255,0.3)] [text-shadow:0.5px_0.5px_0_#fff]"
                            >
                                <i className="pi pi-refresh text-[10px] font-black drop-shadow-[1px_1px_0_rgba(200,200,200,1)]"></i>
                            </button>
                            <div className="relative">
                                {!enteredDays && <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#a48654] text-xs font-black tracking-widest bg-[#fcf8ef] px-2 z-10 whitespace-nowrap [text-shadow:1px_1px_0_#fff]">DAYS</div>}
                                <div className="w-16 h-10 border border-[#a48654] rounded-full flex items-center justify-center bg-[#fdfbf6] shadow-[inset_2px_2px_0_#e8dcb9,inset_-2px_-2px_0_#ffffff]">
                                    {enteredDays && <span className="text-2xl font-black text-[#0B2149] z-20">{enteredDays}</span>}
                                </div>
                            </div>
                            <button
                                onClick={handleSubmit}
                                className="w-6 h-6 rounded-full border border-[#1f3b1f] text-[#1f3b1f] flex items-center justify-center bg-white hover:bg-[#eaf4ea] transition-all shadow-[inset_1px_1px_0_#ffffff,inset_-1px_-1px_0_#b5ccb5] active:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.3),inset_-1px_-1px_1px_rgba(255,255,255,0.3)] [text-shadow:0.5px_0.5px_0_#fff]"
                            >
                                <i className="pi pi-check text-[10px] font-black drop-shadow-[1px_1px_0_rgba(200,200,200,1)]"></i>
                            </button>
                        </div>

                        <div className="flex flex-wrap justify-center sm:justify-between items-center gap-2 sm:gap-0 bg-[#f7eedc] rounded px-2 py-3 sm:px-3 sm:py-3 calc-border-4">
                            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                                <button
                                    key={num}
                                    onClick={() => handleNumberClick(num)}
                                    className="text-[#0B2149] font-bold text-xl sm:text-2xl w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center hover:bg-[#ebd8b7] rounded transition-colors"
                                >
                                    {num}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Lower Controls Section */}
                    <div className="calc-border-4 rounded-lg p-3 bg-[#fdfbf6] mb-4">
                        {/* MDL Section */}
                        <div className="flex items-center justify-between mb-3 gap-2">
                            <div className="flex-1 h-6 bg-white border border-[#a48654] rounded-[4px] shadow-[inset_2px_2px_0_#e8dcb9,inset_-2px_-2px_0_#ffffff]"></div>

                            <div className="border border-[#b38728] bg-[#f7eedc] px-6 py-1 rounded-[4px] flex flex-col items-center justify-center min-w-[70px] shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#d4af37]">
                                <div className="text-[11px] font-black text-[#69512a] [text-shadow:1px_1px_0_#fff]">MDL.</div>
                                <div className="text-xl font-black text-[#8c7355] leading-none mt-0.5 [text-shadow:1px_1px_0_#fff]">{mdl}</div>
                            </div>

                            <div className="flex-1 h-6 bg-white border border-[#a48654] rounded-[4px] shadow-[inset_2px_2px_0_#e8dcb9,inset_-2px_-2px_0_#ffffff]"></div>
                        </div>

                        {/* PHS Stats Section */}
                        <div className="border border-[#557855] bg-[#f0f7f0] rounded-[4px] flex justify-between p-3 mb-3 text-center text-[#2e4d2e] shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#b5ccb5]">
                            <div className="flex flex-col items-center flex-1">
                                <div className="text-xs font-black mb-1 [text-shadow:1px_1px_0_#fff]">FACES</div>
                                <div className="flex items-center gap-1 text-base font-black">
                                    <button onClick={handleFctDec} disabled={availableFacets.indexOf(fct) <= 0} className={availableFacets.indexOf(fct) > 0 ? 'hover:text-[#1c3a1c] [text-shadow:1px_1px_0_#fff]' : 'opacity-30'}><i className="pi pi-angle-left text-sm drop-shadow-[1px_1px_0_#fff]"></i></button>
                                    <span className="w-4 [text-shadow:1px_1px_0_#fff]">{fct || '-'}</span>
                                    <button onClick={handleFctInc} disabled={availableFacets.indexOf(fct) >= availableFacets.length - 1} className={availableFacets.indexOf(fct) < availableFacets.length - 1 ? 'hover:text-[#1c3a1c] [text-shadow:1px_1px_0_#fff]' : 'opacity-30'}><i className="pi pi-angle-right text-sm drop-shadow-[1px_1px_0_#fff]"></i></button>
                                </div>
                            </div>
                            <div className="w-[2px] border-l border-l-[#7a9e7a] border-r border-r-white my-1"></div>
                            <div className="flex flex-col items-center flex-1">
                                <div className="text-xs font-black mb-1 [text-shadow:1px_1px_0_#fff]">PHS.</div>
                                <div className="flex items-center gap-1 text-base font-black">
                                    <button onClick={handlePhsDec} disabled={availablePhases.indexOf(phs) <= 0} className={availablePhases.indexOf(phs) > 0 ? 'hover:text-[#1c3a1c] [text-shadow:1px_1px_0_#fff]' : 'opacity-30'}><i className="pi pi-angle-left text-sm drop-shadow-[1px_1px_0_#fff]"></i></button>
                                    <span className="w-4 [text-shadow:1px_1px_0_#fff]">{phs || '-'}</span>
                                    <button onClick={handlePhsInc} disabled={availablePhases.indexOf(phs) >= availablePhases.length - 1} className={availablePhases.indexOf(phs) < availablePhases.length - 1 ? 'hover:text-[#1c3a1c] [text-shadow:1px_1px_0_#fff]' : 'opacity-30'}><i className="pi pi-angle-right text-sm drop-shadow-[1px_1px_0_#fff]"></i></button>
                                </div>
                            </div>
                            <div className="w-[2px] border-l border-l-[#7a9e7a] border-r border-r-white my-1"></div>
                            <div className="flex flex-col items-center flex-[1.5]">
                                <div className="text-[10px] sm:text-xs font-black mb-1 leading-tight [text-shadow:1px_1px_0_#fff]">NUMBER OF DAYS FOR PHASE</div>
                                <div className="text-base font-black flex items-center h-5 [text-shadow:1px_1px_0_#fff]">{numberOfDaysForPhase ? `${numberOfDaysForPhase} DAYS` : '0 DAYS'}</div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-3 gap-2">
                            <button onClick={() => handleViewClick(true)} className="flex items-center justify-center gap-1.5 border border-[#304156] text-[#304156] rounded-[4px] py-1.5 text-xs font-black bg-white hover:bg-[#f0f4f8] transition-all shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#cbd5e1] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.2),inset_-1px_-1px_2px_rgba(255,255,255,0.2)] [text-shadow:1px_1px_0_#fff]">
                                <i className="pi pi-print text-sm drop-shadow-[1px_1px_0_rgba(200,200,200,1)]"></i> PRINT
                            </button>
                            <button onClick={() => handleViewClick(false)} disabled={isViewing} className={`flex items-center justify-center gap-1.5 border border-[#1f3b1f] text-[#1f3b1f] rounded-[4px] py-1.5 text-xs font-black bg-white hover:bg-[#eaf4ea] transition-all shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#b5ccb5] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.2),inset_-1px_-1px_2px_rgba(255,255,255,0.2)] [text-shadow:1px_1px_0_#fff] ${isViewing ? 'opacity-50' : ''}`}>
                                <i className={`pi ${isViewing ? 'pi-spin pi-spinner' : 'pi-eye'} text-sm drop-shadow-[1px_1px_0_rgba(200,200,200,1)]`}></i> VIEW
                            </button>
                            <button
                                type="button"
                                onClick={handleSubmit}
                                className="flex items-center justify-center gap-1.5 border border-[#4a2459] text-[#4a2459] rounded-[4px] py-1.5 text-xs font-black bg-white hover:bg-[#f3eaf5] transition-all shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#d8b8e0] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.2),inset_-1px_-1px_2px_rgba(255,255,255,0.2)] [text-shadow:1px_1px_0_#fff]"
                            >
                                <i className="pi pi-table text-sm drop-shadow-[1px_1px_0_rgba(200,200,200,1)]"></i> GENERATE CHART
                            </button>
                        </div>
                    </div>

                    {/* Footer Image Area */}
                    <div className="w-full flex justify-center pointer-events-none -mt-[15%] -mb-[25%]">
                        {/* 
                          To use your custom image:
                          1. Place the image in the frontend/public folder
                          2. Change the src below to match your filename (e.g., "/my-image.png")
                        */}
                        <img src="/footer-image.png" alt="Footer Illustration" className="w-[calc(100%+56px)] sm:w-[calc(100%+88px)] max-w-none h-auto block" />
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Shanaz357;
