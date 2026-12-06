import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import axios from 'axios';
import * as htmlToImage from 'html-to-image';
import { Dropdown } from 'primereact/dropdown';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';

const DEFAULT_WEEK_PROMISES = [
    "I WILL MAKE YOU A GREAT NATION; GEN 12:2",
    "I WILL GIVE YOU TREASURES HIDDEN IN THE DARKNESS - SECRET PLACES; ISA 45:3",
    "ONLY ASK, I WILL GIVE YOU NATIONS AS YOUR INHERITANCE; PSA 2:8",
    "GOD IS MY FATHER AND POTTER. I AM, WORK OF HIS HAND; ISA 64:8",
    "GOD CREATED ALL THINGS. EVERYTHING IS FROM HIS HANDS; JOH 1:3",
    "I AM WITH YOU ALWAYS, GO, TRAIN, MULTIPLY; MAT 28:18-20"
];

const FALLBACK_BOOK_NAMES = {
    GEN: 'GENESIS',
    EXO: 'EXODUS',
    LEV: 'LEVITICUS',
    NUM: 'NUMBERS',
    DEU: 'DEUTERONOMY',
    JOS: 'JOSHUA',
    JDG: 'JUDGES',
    JUDG: 'JUDGES',
    RUT: 'RUTH',
    '1SA': '1 SAMUEL',
    '1SAM': '1 SAMUEL',
    '2SA': '2 SAMUEL',
    '2SAM': '2 SAMUEL',
    '1KI': '1 KINGS',
    '1KIN': '1 KINGS',
    '2KI': '2 KINGS',
    '2KIN': '2 KINGS',
    '1CH': '1 CHRONICLES',
    '1CHR': '1 CHRONICLES',
    '2CH': '2 CHRONICLES',
    '2CHR': '2 CHRONICLES',
    EZR: 'EZRA',
    EZRA: 'EZRA',
    NEH: 'NEHEMIAH',
    EST: 'ESTHER',
    JOB: 'JOB',
    PSA: 'PSALMS',
    PSALM: 'PSALMS',
    PSALMS: 'PSALMS',
    PRO: 'PROVERBS',
    PROV: 'PROVERBS',
    ECC: 'ECCLESIASTES',
    SOS: 'SONG OF SOLOMON',
    SON: 'SONG OF SOLOMON',
    ISA: 'ISAIAH',
    JER: 'JEREMIAH',
    LAM: 'LAMENTATIONS',
    EZE: 'EZEKIEL',
    DAN: 'DANIEL',
    HOS: 'HOSEA',
    JOE: 'JOEL',
    JOEL: 'JOEL',
    AMO: 'AMOS',
    AMOS: 'AMOS',
    OBA: 'OBADIAH',
    OBAD: 'OBADIAH',
    JON: 'JONAH',
    MIC: 'MICAH',
    NAH: 'NAHUM',
    NAM: 'NAHUM',
    HAB: 'HABAKKUK',
    ZEP: 'ZEPHANIAH',
    HAG: 'HAGGAI',
    ZEC: 'ZECHARIAH',
    MAL: 'MALACHI',
    MAT: 'MATTHEW',
    MAR: 'MARK',
    MRK: 'MARK',
    LUK: 'LUKE',
    JOH: 'JOHN',
    JOHN: 'JOHN',
    ACT: 'ACTS',
    ACTS: 'ACTS',
    ROM: 'ROMANS',
    '1CO': '1 CORINTHIANS',
    '1COR': '1 CORINTHIANS',
    '2CO': '2 CORINTHIANS',
    '2COR': '2 CORINTHIANS',
    GAL: 'GALATIANS',
    EPH: 'EPHESIANS',
    PHP: 'PHILIPPIANS',
    PHIL: 'PHILIPPIANS',
    COL: 'COLOSSIANS',
    '1TH': '1 THESSALONIANS',
    '1THES': '1 THESSALONIANS',
    '2TH': '2 THESSALONIANS',
    '2THES': '2 THESSALONIANS',
    '1TI': '1 TIMOTHY',
    '1TIM': '1 TIMOTHY',
    '2TI': '2 TIMOTHY',
    '2TIM': '2 TIMOTHY',
    TIT: 'TITUS',
    PHM: 'PHILEMON',
    PLO: 'PHILEMON',
    HEB: 'HEBREWS',
    JAM: 'JAMES',
    JAS: 'JAMES',
    '1PE': '1 PETER',
    '1PET': '1 PETER',
    '2PE': '2 PETER',
    '2PET': '2 PETER',
    '1JN': '1 JOHN',
    '1JHN': '1 JOHN',
    '2JN': '2 JOHN',
    '2JHN': '2 JOHN',
    '3JN': '3 JOHN',
    '3JHN': '3 JOHN',
    JUD: 'JUDE',
    JUDE: 'JUDE',
    REV: 'REVELATION'
};

// Split a reading entry like "PROVERBS 22" or "1 CORINTHIANS 1-4" into { bookName, chapterPart }
const splitBookAndChapter = (rawText) => {
    const clean = String(rawText || '').trim();
    if (!clean) return { bookName: '', chapterPart: '' };
    const match = clean.match(/^(.+?)\s+(\d+(?:\s*[-–]\s*\d+)?(?::\d+(?:\s*[-–]\s*\d+)?)?)$/);
    if (match) {
        return {
            bookName: match[1].trim().toUpperCase(),
            chapterPart: match[2].trim().replace(/-/g, '–')
        };
    }
    return { bookName: clean.toUpperCase(), chapterPart: '' };
};

const formatArtForVCard = (dayObj) => {
    if (!dayObj) return '30min';
    let mins = Number(dayObj.artMins) || 0;
    if (!mins && dayObj.art) {
        const s = String(dayObj.art).trim();
        const hrM = s.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|h)/i);
        const minM = s.match(/(\d+(?:\.\d+)?)\s*(?:mins|min|m)(?!\w)/i);
        if (hrM) mins += parseFloat(hrM[1]) * 60;
        if (minM) mins += parseFloat(minM[1]);
        if (!hrM && !minM) {
            const num = parseFloat(s);
            if (!isNaN(num)) mins = num;
        }
    }
    mins = Math.round(mins);
    if (mins <= 0) return String(dayObj.art || '30min').replace(/(\d+)m$/i, '$1min');
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return `${h}H ${m}min`;
    if (h > 0) return `${h}H`;
    return `${m}min`;
};

const parseChartPayloadToWeeks = (rawApiData) => {
    if (!rawApiData) return null;
    let parsed = {};
    try {
        parsed =
            typeof rawApiData.state_payload === 'string'
                ? JSON.parse(rawApiData.state_payload)
                : rawApiData.state_payload || {};
    } catch (e) {
        parsed = {};
    }

    const fullPlan = parsed.fullPlan || {};
    const mod = Number(rawApiData.module || fullPlan.mdl || parsed.mdl) || 5;
    const rawFct = Number(rawApiData.facet || fullPlan.fct || parsed.fct) || 2;
    const fct = mod === 5 && rawFct < 2 ? 2 : rawFct;
    const phs = Number(rawApiData.phase || fullPlan.phs || parsed.phs) || 1;
    const maxPhases = Number(parsed.maxPhases || fullPlan.maxPhases) || 1;

    const rawChunks = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.payload)
        ? parsed.payload
        : Array.isArray(fullPlan.chunks)
        ? fullPlan.chunks
        : Array.isArray(parsed.chunks)
        ? parsed.chunks
        : [];

    let seqDay = 0;
    const chunks = rawChunks.map((ch, idx) => {
        const weekNumber = ch.weekNumber || idx + 1;
        const days = (ch.days || []).map((d, dIdx) => {
            seqDay += 1;
            return {
                ...d,
                dayInWeek: dIdx + 1,
                dayIndex: d.dayIndex ?? d.id ?? seqDay,
                dateLabel: d.dateLabel || d.day || `Day ${dIdx + 1}`
            };
        });
        const rawPromise = [ch.promiseNote, ch.promiseInput]
            .map((s) => String(s || '').trim())
            .filter(Boolean)
            .join(' ');
        return {
            ...ch,
            id: ch.id || `week_${weekNumber}`,
            weekNumber,
            promisePrefix: (ch.promises || "GOD'S PROMISES :").trim(),
            promiseBody: rawPromise || DEFAULT_WEEK_PROMISES[idx % DEFAULT_WEEK_PROMISES.length],
            days
        };
    });

    return {
        id: rawApiData.id || null,
        module: mod,
        facet: fct,
        phase: phs,
        maxPhases,
        bannerText:
            rawApiData.banner_text ||
            rawApiData.chart_name ||
            parsed.chartName ||
            fullPlan.bannerText ||
            `MAIN CHART (MDL ${mod} - FCT ${fct} - PHS ${phs})`,
        tLabel: rawApiData.t_label || 'T',
        logoUrl: rawApiData.logo_url || null,
        seg1Period: parsed.seg1Period || fullPlan.seg1Period || parsed.segmentPeriods?.[1] || 'morning',
        seg2Period: parsed.seg2Period || fullPlan.seg2Period || parsed.segmentPeriods?.[2] || 'morning',
        mainSlotPeriods: parsed.mainSlotPeriods || fullPlan.mainSlotPeriods || ['morning', 'evening', 'evening'],
        bkArBks: parsed.bkArBks || fullPlan.bkArBks || null,
        bkArArt: parsed.bkArArt || fullPlan.bkArArt || null,
        chunks
    };
};

const EditableText = ({ value, onChange, className = '', isTextarea = false, placeholder = 'Click to edit' }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [tempValue, setTempValue] = useState(value);

    useEffect(() => {
        setTempValue(value);
    }, [value]);

    const handleBlur = () => {
        setIsEditing(false);
        onChange(tempValue);
    };

    const handleKeyDown = (e) => {
        if (!isTextarea && e.key === 'Enter') {
            e.preventDefault();
            handleBlur();
        }
    };

    if (isEditing) {
        if (isTextarea) {
            return (
                <textarea
                    autoFocus
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    onBlur={handleBlur}
                    className={`w-full bg-black/30 border border-dashed border-white/60 text-white rounded p-1 outline-none resize-none ${className}`}
                    rows={2}
                />
            );
        }
        return (
            <input
                autoFocus
                type="text"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                className={`w-full bg-black/30 border border-dashed border-white/60 text-white rounded px-1 py-0.5 outline-none ${className}`}
            />
        );
    }

    return (
        <div
            onClick={() => setIsEditing(true)}
            className={`cursor-pointer hover:ring-1 hover:ring-white/40 rounded transition-all ${className} ${
                !value ? 'opacity-60 italic' : ''
            }`}
        >
            {value || placeholder}
        </div>
    );
};

// Bullet item displaying BOOK NAME in white and CHAPTER RANGE in bright yellow (#ffe600)
const EditableBulletItem = ({ value, onChange, fontSizeClass, textShadow = '' }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [tempValue, setTempValue] = useState(value);

    useEffect(() => {
        setTempValue(value);
    }, [value]);

    const handleBlur = () => {
        setIsEditing(false);
        onChange(tempValue);
    };

    if (isEditing) {
        return (
            <input
                autoFocus
                type="text"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleBlur();
                    }
                }}
                className={`w-full bg-black/40 border border-dashed border-yellow-300 text-white font-black uppercase rounded px-1.5 py-0.5 outline-none ${fontSizeClass}`}
            />
        );
    }

    const { bookName, chapterPart } = splitBookAndChapter(value);

    return (
        <div
            onClick={() => setIsEditing(true)}
            className={`cursor-pointer hover:ring-1 hover:ring-white/40 rounded px-0.5 font-black uppercase tracking-wide leading-tight whitespace-nowrap truncate ${fontSizeClass}`}
            style={{ textShadow }}
            title="Click to edit"
        >
            <span className="text-white">{bookName || 'CLICK TO EDIT'}</span>
            {chapterPart && <span className="text-[#ffe600] ml-1.5">{chapterPart}</span>}
        </div>
    );
};

const VCard = ({ data, onChange, onRemove }) => {
    const updateField = (field, val) => {
        onChange({ ...data, [field]: val });
    };

    const updateBullet = (idx, val) => {
        const newBullets = [...(data.bullets || [])];
        newBullets[idx] = val;
        updateField('bullets', newBullets);
    };

    const removeBullet = (idx) => {
        const newBullets = (data.bullets || []).filter((_, i) => i !== idx);
        updateField('bullets', newBullets);
    };

    const handleImageUpload = (field) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files?.[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    updateField(field, event.target.result);
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    };

    const isBackCard = data.variant === 'back';
    const sideColor = data.sideColor || '#00a2ff';
    const footerColor = data.footerColor || '#0074e8';
    const bodyColor = data.bodyColor || '#062d6b';
    const bullets = Array.isArray(data.bullets) ? data.bullets : [];

    // Dynamic typography scaling so 3..10+ books always fit cleanly without clipping
    const bulletStyle = useMemo(() => {
        const count = bullets.length;
        if (count <= 5) {
            return { fontCls: 'text-[19px]', gapCls: 'gap-2.5', dotSize: 'w-2.5 h-2.5' };
        }
        if (count <= 7) {
            return { fontCls: 'text-[17px]', gapCls: 'gap-1.5', dotSize: 'w-2.5 h-2.5' };
        }
        if (count <= 9) {
            return { fontCls: 'text-[14.5px]', gapCls: 'gap-1', dotSize: 'w-2 h-2' };
        }
        return { fontCls: 'text-[12.5px]', gapCls: 'gap-0.5', dotSize: 'w-2 h-2' };
    }, [bullets.length]);

    const bulletShadow = isBackCard
        ? '0 2px 6px rgba(0, 0, 0, 0.92), 0 1px 2px rgba(0, 0, 0, 0.95)'
        : '0 1px 3px rgba(0, 0, 0, 0.45)';

    return (
        <div
            className="vcard-unit relative group w-[534px] h-[306px] flex-shrink-0 flex flex-col border-[2px] border-black bg-white shadow-lg overflow-hidden mx-auto"
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
            {/* Hover Delete Button (hidden in print) */}
            <button
                type="button"
                onClick={onRemove}
                title="Remove Card"
                className="print:hidden absolute top-1.5 right-1.5 z-40 bg-red-600/90 hover:bg-red-700 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer"
            >
                <i className="pi pi-times text-[10px]"></i>
            </button>

            {/* UPPER SECTION: Left Vertical Sky-Blue Sidebar + Right Main Content */}
            <div className="flex-1 flex min-h-0 w-full">
                {/* Left Vertical Bright Sky-Blue Bar (DAILY BREAD or WEEK 1 / DAY 1) */}
                <div
                    className="w-[48px] flex-shrink-0 flex items-center justify-center relative"
                    style={{
                        backgroundColor: sideColor,
                        borderRight: '1px solid rgba(255,255,255,0.22)'
                    }}
                >
                    <div className="rotate-180 flex items-center justify-center" style={{ writingMode: 'vertical-rl' }}>
                        <EditableText
                            value={data.leftLabel}
                            onChange={(v) => updateField('leftLabel', v)}
                            className="text-white font-black text-[20px] tracking-[0.14em] uppercase whitespace-nowrap text-center leading-none"
                        />
                    </div>
                </div>

                {/* Main Card Body (Deep Navy for Front / Lighthouse Sunset for Back) */}
                <div
                    className="flex-1 relative flex flex-col min-w-0 overflow-hidden"
                    style={{
                        backgroundColor: bodyColor,
                        backgroundImage: data.bgImage ? `url(${data.bgImage})` : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: isBackCard ? 'right center' : 'center',
                        backgroundRepeat: 'no-repeat'
                    }}
                >
                    {/* Readability Gradient Overlay for Scenic Back Card */}
                    {data.bgImage && (
                        <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(90deg, rgba(3, 21, 56, 0.78) 0%, rgba(4, 27, 68, 0.50) 48%, rgba(4, 27, 68, 0.10) 100%)'
                            }}
                        />
                    )}

                    {/* Optional Background Upload Trigger on Hover (Back Card) */}
                    {isBackCard && (
                        <button
                            type="button"
                            onClick={() => handleImageUpload('bgImage')}
                            title="Change Scenic Background Image"
                            className="print:hidden absolute top-1.5 right-9 z-30 bg-black/55 hover:bg-black/80 text-white text-[10px] font-bold px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                            <i className="pi pi-image mr-1 text-[10px]"></i>BG
                        </button>
                    )}

                    {/* Main Content Layer */}
                    <div className="relative z-10 flex-1 flex items-center px-5 py-2.5 min-h-0">
                        {/* Left Column: Reading Bullets */}
                        <div className={`flex-1 min-w-0 flex flex-col justify-center ${bulletStyle.gapCls}`}>
                            {bullets.map((bullet, idx) => (
                                <div key={idx} className="flex items-center gap-3 group/bullet relative min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => removeBullet(idx)}
                                        title="Remove Item"
                                        className="print:hidden opacity-0 group-hover/bullet:opacity-100 text-red-300 hover:text-red-400 absolute -left-4 transition-opacity cursor-pointer"
                                    >
                                        <i className="pi pi-minus-circle text-[11px]"></i>
                                    </button>
                                    <span
                                        className={`${bulletStyle.dotSize} rounded-full bg-white shrink-0 shadow-[0_1px_3px_rgba(0,0,0,0.6)]`}
                                    />
                                    <div className="flex-1 min-w-0">
                                        <EditableBulletItem
                                            value={bullet}
                                            onChange={(v) => updateBullet(idx, v)}
                                            fontSizeClass={bulletStyle.fontCls}
                                            textShadow={bulletShadow}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Right Column (Front Card ONLY): Circular Logo Emblem + Rounded ART Box */}
                        {!isBackCard && (
                            <div className="w-[152px] shrink-0 flex flex-col items-center justify-start gap-3 pl-2 self-start pt-1">
                                {/* Circular RLLT Emblem Logo */}
                                {data.topRightLogo ? (
                                    <div
                                        onClick={() => handleImageUpload('topRightLogo')}
                                        title="Click to change emblem logo"
                                        className="w-[68px] h-[68px] rounded-full overflow-hidden cursor-pointer hover:scale-105 transition-transform shadow-[0_4px_14px_rgba(0,0,0,0.45)] border-2 border-white/25 bg-white flex items-center justify-center"
                                    >
                                        <img
                                            src={data.topRightLogo}
                                            alt="RLLT Emblem"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div
                                        onClick={() => handleImageUpload('topRightLogo')}
                                        className="w-[68px] h-[68px] rounded-full border-2 border-dashed border-white/50 flex items-center justify-center text-white/60 cursor-pointer hover:bg-white/10 transition-colors"
                                        title="Click to upload logo"
                                    >
                                        <i className="pi pi-image text-xl"></i>
                                    </div>
                                )}

                                {/* Rounded White-Bordered ART Box */}
                                <div className="w-full rounded-[10px] border-[2px] border-white/95 bg-[#042154]/80 px-3 py-2 text-center shadow-[0_4px_12px_rgba(0,0,0,0.35)]">
                                    <div className="text-white font-black text-[19px] leading-tight tracking-wider uppercase">
                                        ART
                                    </div>
                                    <EditableText
                                        value={data.artValue || data.topRightText || '30min'}
                                        onChange={(v) => updateField('artValue', v)}
                                        className="text-[#ffe600] font-black text-[19px] leading-tight tracking-wide mt-0.5 text-center"
                                        placeholder="2H 25min"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Bottom Dark Strip inside Back Card for MDL - FCT - PHS */}
                    {isBackCard && (
                        <div className="relative z-10 w-full bg-[#020f24]/75 px-4 py-1.5 flex items-center justify-end shrink-0">
                            <EditableText
                                value={data.bottomRightBoxText}
                                onChange={(v) => updateField('bottomRightBoxText', v)}
                                className="text-white font-black text-[15px] tracking-[0.06em] uppercase text-right leading-none"
                                placeholder="MDL 5 – FCT 2 – PHS 1"
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* FULL-WIDTH BOTTOM BLUE FOOTER BAND (Matches Screenshot #2) */}
            <div
                className="w-full h-[46px] shrink-0 flex items-center justify-center px-4 border-t-[2px] border-[#00c2ff]"
                style={{ backgroundColor: footerColor }}
            >
                {!isBackCard ? (
                    <div className="w-full flex items-center justify-center gap-2 overflow-hidden">
                        <span className="text-white font-black text-[13px] tracking-wide uppercase whitespace-nowrap shrink-0">
                            {data.promisePrefix || "GOD'S PROMISES :"}
                        </span>
                        <div className="min-w-0 truncate">
                            <EditableText
                                value={data.footerText}
                                onChange={(v) => updateField('footerText', v)}
                                className="text-[#ffe600] font-black text-[13px] tracking-wide uppercase truncate"
                                placeholder="I WILL MAKE YOU A GREAT NATION; GEN 12:2"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="w-full text-center">
                        {data.footerText ? (
                            <EditableText
                                value={data.footerText}
                                onChange={(v) => updateField('footerText', v)}
                                className="text-[#ffe600] font-black text-[13px] tracking-wide uppercase truncate"
                                placeholder=""
                            />
                        ) : (
                            <div
                                onClick={() => updateField('footerText', ' ')}
                                className="w-full h-5 cursor-pointer"
                                title="Click to add optional footer text"
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const VCardChart = () => {
    const toast = useRef(null);
    const [savedCharts, setSavedCharts] = useState([]);
    const [selectedSavedChart, setSelectedSavedChart] = useState(null);
    const [loadedPlan, setLoadedPlan] = useState(null);
    const [selectedWeekNum, setSelectedWeekNum] = useState(null);
    const [selectedDayInWeek, setSelectedDayInWeek] = useState(null);
    const [booksDB, setBooksDB] = useState([]);

    // Header/save metadata
    const [bannerText, setBannerText] = useState('');
    const [tLabel, setTLabel] = useState('T');

    // V-Cards Data
    const [vCards, setVCards] = useState([]);
    const [isPrinting, setIsPrinting] = useState(false);

    const host = 'http://' + window.location.hostname + ':8000';

    // Map book short forms -> FULL UPPERCASE BIBLE BOOK NAMES (matching ReadingPlanStudentView & Screenshot #2)
    const bookShortFormMap = useMemo(() => {
        const map = { ...FALLBACK_BOOK_NAMES };
        (booksDB || []).forEach((b) => {
            const fullName = String(b?.name || '').trim().toUpperCase();
            if (!fullName) return;
            const sf = String(b?.short_form || '').trim().toUpperCase();
            if (sf) {
                map[sf] = fullName;
                map[sf.replace(/[.\s]+/g, '')] = fullName;
            }
            map[fullName] = fullName;
            map[fullName.replace(/[.\s]+/g, '')] = fullName;
        });
        return map;
    }, [booksDB]);

    const expandBookText = useCallback(
        (rawEntry) => {
            const trimmed = String(rawEntry || '').trim();
            if (!trimmed) return '';
            const match = trimmed.match(/^([1-3]?\s*[A-Za-z.]+(?:\s+[A-Za-z.]+)*?)(\s+\d.*)?$/);
            if (!match) return trimmed.toUpperCase();

            const rawBook = match[1].trim().toUpperCase();
            const rest = (match[2] || '').trim().replace(/-/g, '–');
            const compact = rawBook.replace(/[.\s]+/g, '');
            const resolved = bookShortFormMap[rawBook] || bookShortFormMap[compact] || rawBook;
            return rest ? `${resolved} ${rest}` : resolved;
        },
        [bookShortFormMap]
    );

    const buildVCardPairForDay = useCallback(
        (planObj, weekNum, dayInWeekNum) => {
            if (!planObj || !Array.isArray(planObj.chunks) || planObj.chunks.length === 0) return [];
            const chunk =
                planObj.chunks.find((c) => Number(c.weekNumber) === Number(weekNum)) || planObj.chunks[0];
            const daysArr = Array.isArray(chunk?.days) ? chunk.days : [];
            const dayObj =
                daysArr.find((d) => Number(d.dayInWeek) === Number(dayInWeekNum)) || daysArr[0];
            if (!dayObj) return [];

            const morningBullets = [];
            const eveningBullets = [];

            const pushParts = (targetArr, rawStr) => {
                if (!rawStr) return;
                String(rawStr)
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .forEach((part) => {
                        const expanded = expandBookText(part);
                        if (expanded) targetArr.push(expanded);
                    });
            };

            const seg1Period = planObj.seg1Period || 'morning';
            const seg2Period = planObj.seg2Period || 'morning';
            const mainPeriods = Array.isArray(planObj.mainSlotPeriods)
                ? planObj.mainSlotPeriods
                : ['morning', 'evening', 'evening'];

            if (dayObj.m1b) pushParts(seg1Period === 'evening' ? eveningBullets : morningBullets, dayObj.m1b);
            if (dayObj.m2b) pushParts(seg2Period === 'evening' ? eveningBullets : morningBullets, dayObj.m2b);

            if (Array.isArray(dayObj.mainSlots) && dayObj.mainSlots.length > 0) {
                dayObj.mainSlots.forEach((sl, idx) => {
                    if (!sl || !sl.bookText) return;
                    const period = sl.period || mainPeriods[idx] || (idx === 0 ? 'morning' : 'evening');
                    pushParts(period === 'evening' ? eveningBullets : morningBullets, sl.bookText);
                });
            } else {
                if (dayObj.m3b_morning) {
                    pushParts(mainPeriods[0] === 'evening' ? eveningBullets : morningBullets, dayObj.m3b_morning);
                }
                if (dayObj.m3b_evening) {
                    pushParts(mainPeriods[1] === 'evening' ? eveningBullets : morningBullets, dayObj.m3b_evening);
                }
                if (dayObj.m3b_slot3) {
                    pushParts(mainPeriods[2] === 'evening' ? eveningBullets : morningBullets, dayObj.m3b_slot3);
                }
            }

            // If all readings landed in one side (e.g., single-session chart), split evenly across front & back cards
            let frontList = morningBullets;
            let backList = eveningBullets;
            if (frontList.length > 1 && backList.length === 0) {
                const mid = Math.ceil(frontList.length / 2);
                backList = frontList.slice(mid);
                frontList = frontList.slice(0, mid);
            } else if (backList.length > 1 && frontList.length === 0) {
                const mid = Math.ceil(backList.length / 2);
                frontList = backList.slice(0, mid);
                backList = backList.slice(mid);
            }

            const resolvedWeekNum = chunk.weekNumber || 1;
            const resolvedDayInWeek = dayObj.dayInWeek || 1;
            const artFormatted = formatArtForVCard(dayObj);
            const mdlFctPhsText = `MDL ${planObj.module} – FCT ${planObj.facet} – PHS ${planObj.phase}`;

            return [
                {
                    id: `front_w${resolvedWeekNum}_d${resolvedDayInWeek}`,
                    variant: 'front',
                    leftLabel: 'DAILY BREAD',
                    sideColor: '#00a2ff',
                    footerColor: '#0074e8',
                    bodyColor: '#062d6b',
                    bgImage: '',
                    bullets: frontList.length > 0 ? frontList : ['PROVERBS 1'],
                    topRightLogo: '/custom-logo.png',
                    artValue: artFormatted,
                    promisePrefix: chunk.promisePrefix || "GOD'S PROMISES :",
                    footerText: chunk.promiseBody || DEFAULT_WEEK_PROMISES[0]
                },
                {
                    id: `back_w${resolvedWeekNum}_d${resolvedDayInWeek}`,
                    variant: 'back',
                    leftLabel: `WEEK ${resolvedWeekNum} / DAY ${resolvedDayInWeek}`,
                    sideColor: '#00a2ff',
                    footerColor: '#0074e8',
                    bodyColor: '#062d6b',
                    bgImage: '/lighthouse.jpg',
                    bullets: backList.length > 0 ? backList : ['PSALMS 1'],
                    bottomRightBoxText: mdlFctPhsText,
                    footerText: ''
                }
            ];
        },
        [expandBookText]
    );

    const getDefaultCard = (id) => ({
        id,
        variant: 'front',
        leftLabel: 'DAILY BREAD',
        bgImage: '',
        sideColor: '#00a2ff',
        footerColor: '#0074e8',
        bodyColor: '#062d6b',
        bullets: ['PROVERBS 1', 'PSALMS 1'],
        topRightLogo: '/custom-logo.png',
        artValue: '30min',
        promisePrefix: "GOD'S PROMISES :",
        footerText: DEFAULT_WEEK_PROMISES[0],
        bottomRightBoxText: 'MDL 5 – FCT 2 – PHS 1'
    });

    const fetchSavedChartsAndBooks = useCallback(async () => {
        try {
            const [rpRes, mainRes, booksRes] = await Promise.allSettled([
                axios.get(`${host}/api/charts/reading-plans`, { withCredentials: true }),
                axios.get(`${host}/api/charts/list`, { withCredentials: true }),
                axios.get(`${host}/api/books`, { withCredentials: true })
            ]);

            if (booksRes.status === 'fulfilled' && Array.isArray(booksRes.value.data)) {
                setBooksDB(booksRes.value.data);
            }

            const combined = [];
            const seenMfp = new Set();

            if (rpRes.status === 'fulfilled' && Array.isArray(rpRes.value.data)) {
                rpRes.value.data.forEach((rp) => {
                    const name = rp.chart_name || rp.banner_text || `Reading Plan (Mod ${rp.module} | Fct ${rp.facet} | Ph ${rp.phase})`;
                    const key = `${rp.module}_${rp.facet}_${rp.phase}_${name}`;
                    seenMfp.add(`${rp.module}_${rp.facet}_${rp.phase}`);
                    combined.push({
                        key: `rp_${rp.id || key}`,
                        source: 'reading_plan',
                        id: rp.id,
                        module: rp.module,
                        facet: rp.facet,
                        phase: rp.phase,
                        label: `${name} (MDL ${rp.module} • FCT ${rp.facet} • PHS ${rp.phase})`,
                        raw: rp
                    });
                });
            }

            if (mainRes.status === 'fulfilled' && Array.isArray(mainRes.value.data)) {
                mainRes.value.data.forEach((mc) => {
                    const mfpKey = `${mc.module}_${mc.facet}_${mc.phase}`;
                    if (seenMfp.has(mfpKey)) return;
                    const name = mc.banner_text || mc.label || `Chart (Mod ${mc.module} | Fct ${mc.facet} | Ph ${mc.phase})`;
                    combined.push({
                        key: `mc_${mc.id || mfpKey}`,
                        source: 'main_chart',
                        id: mc.id || null,
                        module: mc.module,
                        facet: mc.facet,
                        phase: mc.phase,
                        label: name.includes('Mod ') || name.includes('MDL ') ? name : `${name} (MDL ${mc.module} • FCT ${mc.facet} • PHS ${mc.phase})`,
                        raw: mc
                    });
                });
            }

            setSavedCharts(combined);
        } catch (err) {
            console.error('Could not fetch saved charts list', err);
        }
    }, [host]);

    useEffect(() => {
        fetchSavedChartsAndBooks();
    }, [fetchSavedChartsAndBooks]);

    // Load selected saved chart's full weeks & days
    useEffect(() => {
        if (!selectedSavedChart) {
            setLoadedPlan(null);
            setSelectedWeekNum(null);
            setSelectedDayInWeek(null);
            setVCards([]);
            return;
        }

        let isCancelled = false;

        const loadFullChart = async () => {
            try {
                let rawData = selectedSavedChart.raw;
                if (selectedSavedChart.source === 'reading_plan' && selectedSavedChart.id) {
                    if (!rawData?.state_payload) {
                        const res = await axios.get(`${host}/api/charts/reading-plans/${selectedSavedChart.id}`, {
                            withCredentials: true
                        });
                        rawData = res.data;
                    }
                } else {
                    const { module, facet, phase } = selectedSavedChart;
                    const res = await axios.get(`${host}/api/charts/sync/${module}/${facet}/${phase}`, {
                        withCredentials: true
                    });
                    rawData = res.data;
                }

                if (isCancelled) return;

                const parsedPlan = parseChartPayloadToWeeks(rawData);
                if (!parsedPlan || !parsedPlan.chunks.length) {
                    toast.current?.show({
                        severity: 'warn',
                        summary: 'Empty Chart',
                        detail: 'No weekly days found in the selected chart.',
                        life: 3000
                    });
                    setLoadedPlan(null);
                    setVCards([]);
                    return;
                }

                setLoadedPlan(parsedPlan);
                setBannerText(parsedPlan.bannerText || '');
                setTLabel(parsedPlan.tLabel || 'T');

                const firstWeek = parsedPlan.chunks[0]?.weekNumber || 1;
                const firstDay = parsedPlan.chunks[0]?.days?.[0]?.dayInWeek || 1;
                setSelectedWeekNum(firstWeek);
                setSelectedDayInWeek(firstDay);

                toast.current?.show({
                    severity: 'success',
                    summary: 'Chart Loaded',
                    detail: `Loaded "${parsedPlan.bannerText}" (${parsedPlan.chunks.length} weeks).`,
                    life: 2200
                });
            } catch (err) {
                console.error('Error loading chart for V-Card:', err);
                toast.current?.show({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'Could not load the selected saved chart.',
                    life: 3000
                });
            }
        };

        loadFullChart();
        return () => {
            isCancelled = true;
        };
    }, [selectedSavedChart, host]);

    // Dropdown options for Weeks & Days in Selected Week
    const weekOptions = useMemo(() => {
        if (!loadedPlan || !Array.isArray(loadedPlan.chunks)) return [];
        return loadedPlan.chunks.map((ch) => ({
            label: `Week ${ch.weekNumber} (${(ch.days || []).length} Days)`,
            value: ch.weekNumber
        }));
    }, [loadedPlan]);

    const dayInWeekOptions = useMemo(() => {
        if (!loadedPlan || selectedWeekNum == null) return [];
        const chunk = loadedPlan.chunks.find((c) => Number(c.weekNumber) === Number(selectedWeekNum));
        if (!chunk || !Array.isArray(chunk.days)) return [];
        return chunk.days.map((d) => ({
            label: d.dateLabel ? `Day ${d.dayInWeek} (${d.dateLabel})` : `Day ${d.dayInWeek}`,
            value: d.dayInWeek
        }));
    }, [loadedPlan, selectedWeekNum]);

    // Rebuild the Front & Back V-Cards automatically whenever chart, week, day, or booksDB changes
    useEffect(() => {
        if (!loadedPlan || selectedWeekNum == null || selectedDayInWeek == null) return;
        const cards = buildVCardPairForDay(loadedPlan, selectedWeekNum, selectedDayInWeek);
        setVCards(cards);
    }, [loadedPlan, selectedWeekNum, selectedDayInWeek, buildVCardPairForDay]);

    const handleWeekChange = (newWeekNum) => {
        setSelectedWeekNum(newWeekNum);
        const targetChunk = loadedPlan?.chunks?.find((c) => Number(c.weekNumber) === Number(newWeekNum));
        const firstDay = targetChunk?.days?.[0]?.dayInWeek || 1;
        setSelectedDayInWeek(firstDay);
    };

    const handleSave = async () => {
        if (!loadedPlan) {
            toast.current?.show({
                severity: 'warn',
                summary: 'Warning',
                detail: 'Please select a saved chart first.',
                life: 3000
            });
            return;
        }

        const formData = new FormData();
        formData.append('module', String(loadedPlan.module));
        formData.append('facet', String(loadedPlan.facet));
        formData.append('phase', String(loadedPlan.phase));
        formData.append('banner_text', bannerText);
        formData.append('t_label', tLabel);
        formData.append('date', new Date().toLocaleDateString('en-GB').replace(/\//g, '-'));
        formData.append('time', new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        formData.append(
            'state_payload',
            JSON.stringify({
                chartId: loadedPlan.id,
                weekNumber: selectedWeekNum,
                dayInWeek: selectedDayInWeek,
                cards: vCards
            })
        );

        try {
            await axios.post(`${host}/api/vcards/sync`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                withCredentials: true
            });
            toast.current?.show({
                severity: 'success',
                summary: 'Saved',
                detail: `V-Card (Week ${selectedWeekNum} / Day ${selectedDayInWeek}) saved successfully.`,
                life: 2500
            });
        } catch (err) {
            console.error(err);
            toast.current?.show({
                severity: 'error',
                summary: 'Error',
                detail: 'Failed to save V-Card layout.',
                life: 3000
            });
        }
    };

    const handlePrint = async () => {
        const cardEls = Array.from(document.querySelectorAll('#printable-vcard .vcard-unit'));
        if (cardEls.length === 0) {
            toast.current?.show({
                severity: 'warn',
                summary: 'Nothing to Print',
                detail: 'Please select a saved chart first to generate the V-Card.',
                life: 3000
            });
            return;
        }

        // Open print window synchronously on user click to prevent popup blockers
        const printWin = window.open('', '_blank', 'width=920,height=660');
        if (!printWin) {
            toast.current?.show({
                severity: 'warn',
                summary: 'Popup Blocked',
                detail: 'Please allow popups for this site to open the Visa Card print preview.',
                life: 3500
            });
            return;
        }

        printWin.document.open();
        printWin.document.write(`
            <!DOCTYPE html>
            <html>
                <head><title>Preparing V-Card Print...</title></head>
                <body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;color:#0B2149;">
                    <div style="text-align:center;">
                        <div style="font-weight:800;font-size:16px;">Preparing Visa Card (89×51 mm) Print Preview...</div>
                    </div>
                </body>
            </html>
        `);
        printWin.document.close();

        setIsPrinting(true);
        try {
            // Capture each V-Card as a high-DPI (300+ DPI) PNG so ALL backgrounds, images,
            // gradients, and white/yellow text ALWAYS print vividly even when Chrome's
            // "Background graphics" checkbox is unchecked!
            const dataUrls = await Promise.all(
                cardEls.map((el) =>
                    htmlToImage.toPng(el, {
                        pixelRatio: 4,
                        cacheBust: true,
                        backgroundColor: '#ffffff',
                        filter: (node) => {
                            if (node?.classList && node.classList.contains('print:hidden')) {
                                return false;
                            }
                            return true;
                        }
                    })
                )
            );

            const cardPagesHtml = dataUrls
                .map(
                    (url, idx) => `
                    <div class="vcard-print-page">
                        <img src="${url}" alt="V-Card Page ${idx + 1}" class="vcard-print-img" />
                    </div>
                `
                )
                .join('\n');

            printWin.document.open();
            printWin.document.write(`
                <!DOCTYPE html>
                <html>
                    <head>
                        <meta charset="utf-8" />
                        <title>V-Card (89×51 mm) - ${bannerText || 'Reading Plan'}</title>
                        <style>
                            @page {
                                size: 89mm 51mm;
                                margin: 0;
                            }
                            * {
                                box-sizing: border-box;
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                            }
                            html, body {
                                margin: 0 !important;
                                padding: 0 !important;
                                width: 89mm;
                                background: #ffffff !important;
                            }
                            .vcard-print-page {
                                width: 89mm;
                                height: 51mm;
                                margin: 0;
                                padding: 0;
                                overflow: hidden;
                                page-break-after: always;
                                break-after: page;
                                page-break-inside: avoid;
                                break-inside: avoid;
                            }
                            .vcard-print-page:last-child {
                                page-break-after: auto;
                                break-after: auto;
                            }
                            .vcard-print-img {
                                display: block;
                                width: 89mm;
                                height: 51mm;
                                object-fit: fill;
                            }
                        </style>
                    </head>
                    <body>
                        ${cardPagesHtml}
                        <script>
                            (function () {
                                var imgs = Array.from(document.querySelectorAll('img'));
                                var pending = imgs.length;
                                function triggerPrint() {
                                    setTimeout(function () {
                                        window.focus();
                                        window.print();
                                    }, 250);
                                }
                                if (pending === 0) {
                                    triggerPrint();
                                    return;
                                }
                                imgs.forEach(function (img) {
                                    if (img.complete && img.naturalWidth > 0) {
                                        pending--;
                                        if (pending === 0) triggerPrint();
                                    } else {
                                        img.onload = img.onerror = function () {
                                            pending--;
                                            if (pending === 0) triggerPrint();
                                        };
                                    }
                                });
                            })();
                        </script>
                    </body>
                </html>
            `);
            printWin.document.close();
        } catch (err) {
            console.error('Failed to render V-Card print images:', err);
            printWin.close();
            toast.current?.show({
                severity: 'error',
                summary: 'Print Error',
                detail: 'Could not generate the Visa Card print preview.',
                life: 3500
            });
        } finally {
            setIsPrinting(false);
        }
    };

    const updateCard = (index, newData) => {
        const newCards = [...vCards];
        newCards[index] = newData;
        setVCards(newCards);
    };

    const removeCard = (index) => {
        setVCards(vCards.filter((_, i) => i !== index));
    };

    const addCard = () => {
        setVCards([...vCards, getDefaultCard(Date.now())]);
    };

    return (
        <div className="p-4 sm:p-8 w-full max-w-full overflow-x-auto bg-gray-50 min-h-screen">
            <Toast ref={toast} />

            {/* Top Toolbar: Saved Chart + Week + Day of Week Selectors + Actions */}
            <div className="bg-[#051220] shadow-2xl rounded-xl border border-white/20 mb-6 print:hidden py-4 px-5 flex flex-wrap justify-between items-center gap-4">
                <div className="flex-shrink-0">
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#f1c40f] uppercase mb-0 whitespace-nowrap">
                        V-CARD CHART EDITOR
                    </h1>
                </div>

                {/* Saved Chart + Week + Day Selector Group */}
                <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
                    {/* Saved Chart Dropdown */}
                    <div className="flex items-center gap-2 bg-white/10 py-1 px-3 rounded-lg border border-white/20 flex-1 min-w-[230px]">
                        <span className="text-[#f1c40f] font-black text-xs uppercase border-r border-white/20 pr-2.5 whitespace-nowrap">
                            Saved Chart:
                        </span>
                        <Dropdown
                            value={selectedSavedChart}
                            options={savedCharts}
                            optionLabel="label"
                            filter
                            filterPlaceholder="Search saved charts..."
                            placeholder="Select a saved chart..."
                            className="border-none w-full h-[36px] flex items-center bg-transparent shadow-none focus:ring-0"
                            onChange={(e) => setSelectedSavedChart(e.value)}
                        />
                    </div>

                    {/* Week Dropdown */}
                    {weekOptions.length > 0 && (
                        <div className="flex items-center gap-2 bg-white/10 py-1 px-3 rounded-lg border border-white/20 min-w-[165px]">
                            <span className="text-[#f1c40f] font-black text-xs uppercase border-r border-white/20 pr-2 whitespace-nowrap">
                                Week:
                            </span>
                            <Dropdown
                                value={selectedWeekNum}
                                options={weekOptions}
                                optionLabel="label"
                                optionValue="value"
                                placeholder="Week"
                                className="border-none w-full h-[36px] flex items-center bg-transparent shadow-none focus:ring-0"
                                onChange={(e) => handleWeekChange(e.value)}
                            />
                        </div>
                    )}

                    {/* Day of Week Dropdown (Day 1, Day 2, Day 3...) */}
                    {dayInWeekOptions.length > 0 && (
                        <div className="flex items-center gap-2 bg-white/10 py-1 px-3 rounded-lg border border-white/20 min-w-[165px]">
                            <span className="text-[#f1c40f] font-black text-xs uppercase border-r border-white/20 pr-2 whitespace-nowrap">
                                Day:
                            </span>
                            <Dropdown
                                value={selectedDayInWeek}
                                options={dayInWeekOptions}
                                optionLabel="label"
                                optionValue="value"
                                placeholder="Select Day"
                                className="border-none w-full h-[36px] flex items-center bg-transparent shadow-none focus:ring-0"
                                onChange={(e) => setSelectedDayInWeek(e.value)}
                            />
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2.5 shrink-0">
                    <Button
                        icon="pi pi-plus"
                        label="Add Card"
                        className="p-button-outlined p-button-warning text-[#f1c40f] border-[#f1c40f] hover:bg-[#f1c40f] hover:text-[#051220] transition-all font-bold"
                        onClick={addCard}
                    />
                    <Button
                        icon="pi pi-save"
                        label="Save Layout"
                        className="p-button p-button-warning border-2 bg-transparent text-[#f1c40f] border-[#f1c40f] hover:bg-[#f1c40f] hover:text-[#051220] transition-all shadow-lg font-bold"
                        onClick={handleSave}
                    />
                    <Button
                        icon={isPrinting ? 'pi pi-spin pi-spinner' : 'pi pi-print'}
                        disabled={isPrinting}
                        className="p-button-rounded p-button-warning border-2 w-11 h-11 bg-transparent text-[#f1c40f] border-[#f1c40f] hover:bg-[#f1c40f] hover:text-[#051220] transition-all shadow-lg"
                        onClick={handlePrint}
                        tooltip="Print Visa Card (89×51 mm Front & Back)"
                    />
                </div>
            </div>

            {/* Quick Day Switcher Pills right above the canvas when a week is loaded */}
            {dayInWeekOptions.length > 0 && (
                <div className="max-w-[1200px] mx-auto mb-4 print:hidden flex flex-wrap items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm">
                    <div className="text-xs font-black text-[#0B2149] uppercase tracking-wider flex items-center gap-2">
                        <i className="pi pi-calendar text-[#0074e8]"></i>
                        <span>
                            Week {selectedWeekNum} — Choose Day:
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {dayInWeekOptions.map((opt) => {
                            const isActive = Number(selectedDayInWeek) === Number(opt.value);
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setSelectedDayInWeek(opt.value)}
                                    className={`px-3 py-1 rounded-lg text-xs font-black uppercase border transition-all cursor-pointer ${
                                        isActive
                                            ? 'bg-[#0074e8] text-white border-[#005bb5] shadow-md'
                                            : 'bg-gray-100 hover:bg-blue-50 text-[#0B2149] border-gray-300'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Printable Content wrapper */}
            <div className="max-w-[1200px] mx-auto bg-gray-100 p-4 sm:p-6 rounded-2xl shadow-xl relative overflow-hidden print-wrapper">
                <div
                    id="printable-vcard"
                    className="w-full bg-white p-6 rounded-xl border border-gray-200 relative"
                    style={{ minHeight: '420px', pageBreakInside: 'avoid' }}
                >
                    <div className="w-full overflow-x-auto -webkit-overflow-scrolling-touch scrollbar-thin">
                        <div className="min-w-[1100px] flex flex-col w-full">
                            {/* V-Cards Side-by-Side Layout (Front & Back — Visa Card 89×51 mm ratio) */}
                            {vCards.length > 0 ? (
                                <div className="w-full flex justify-center py-4">
                                    <div className="grid grid-cols-2 gap-x-7 gap-y-10">
                                        {vCards.map((card, idx) => (
                                            <VCard
                                                key={card.id}
                                                data={card}
                                                onChange={(newData) => updateCard(idx, newData)}
                                                onRemove={() => removeCard(idx)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-gray-400 py-24 text-xl font-bold text-center flex flex-col items-center">
                                    <i className="pi pi-id-card text-6xl mb-4 opacity-50 text-[#0074e8]"></i>
                                    <p className="text-[#0B2149] font-black uppercase tracking-wide">
                                        Select a Saved Chart above to design V-Cards
                                    </p>
                                    <p className="text-sm text-gray-500 mt-1 font-medium">
                                        Choose any saved chart, pick a Week and Day (Day 1, Day 2, Day 3...), and click Print for Visa card size (89×51 mm, Front &amp; Back).
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VCardChart;
