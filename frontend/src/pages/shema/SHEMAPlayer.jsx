import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import AdminHeader from '../../components/layout/AdminHeader';
import ReadingPlanStudentView from '../admin/ReadingPlanStudentView';

const DividerBox = ({ letter, letterColor, num, onClick }) => {
    const hexColor = letterColor.match(/\[(.*?)\]/)[1];
    return (
        <div
            onClick={() => {
                if (onClick) onClick(hexColor);
            }}
            className="flex flex-col items-center justify-start min-w-0 border-[1.5px] sm:border-[2px] bg-white shadow-sm pt-1 sm:pt-1.5 pb-1 sm:pb-1.5 cursor-pointer hover:bg-gray-100 transition-colors touch-manipulation"
            style={{ flex: 1.0, borderColor: hexColor }}
        >
            <span className={`font-serif font-black text-sm sm:text-lg leading-none drop-shadow-sm pb-1 ${letterColor}`}>
                {letter}
            </span>
            <span className="font-black text-[10px] sm:text-xs pt-0.5 sm:pt-1 pb-0.5 leading-none text-black">
                {num}
            </span>
        </div>
    );
};

const Pencil = ({ label, baseNum, bodyColorClass, tipColorClass, textColor, onClick }) => {
    return (
        <div
            onClick={() => {
                const hexMatch = bodyColorClass.match(/\[(.*?)\]/);
                if (hexMatch && onClick) onClick(hexMatch[1]);
            }}
            className="flex flex-col items-center min-w-0 bg-gray-500 border-[1px] border-black cursor-pointer hover:-translate-y-1 transition-transform relative h-full drop-shadow-md pb-0 touch-manipulation"
            style={{ flex: 1.0 }}
        >
            <div className={`w-full h-[20%] relative flex justify-center items-end ${tipColorClass}`}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-[97%] h-full">
                    <polygon points="50,0 0,100 100,100" fill="#f4d1a6" />
                    <polygon points="50,0 25,50 75,50" fill="currentColor" />
                </svg>
            </div>
            <div className={`w-[97%] h-[60%] flex relative ${bodyColorClass} overflow-hidden border-t-2 border-black/10`}>
                <div className="w-[25%] h-full bg-black/20 border-r border-black/10"></div>
                <div className="w-[50%] h-full relative z-10">
                    <span
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 text-[8.5px] sm:text-[11px] font-black uppercase whitespace-nowrap"
                        style={{
                            color: textColor || '#ffffff',
                            textShadow: '-0.5px 0.5px 0px #a39b8c, -1px 1px 0px #8b8374, -2px 2px 0px #635b4c, -3px 3px 0px #4a4336, -4px 4px 4px rgba(0,0,0,0.8)',
                            letterSpacing: label.length > 8 ? '0px' : '1px'
                        }}
                    >
                        {label}
                    </span>
                </div>
                <div className="w-[25%] h-full bg-black/40 border-l border-white/10"></div>
            </div>
            <div className="w-[100%] h-[8%] bg-gradient-to-r from-gray-500 via-gray-200 to-gray-600 flex flex-col justify-between py-[1px] sm:py-[2px] relative shadow-lg z-10 border-t-2 border-black/20 overflow-hidden">
                <div className="w-full h-[1px] bg-black/20 shadow-sm"></div>
                <div className="w-full h-[1px] bg-white/50"></div>
                <div className="w-full h-[1px] bg-black/20 shadow-sm"></div>
                <div className="w-full h-[1px] bg-white/50"></div>
            </div>
            <div className={`w-[97%] h-[12%] flex items-center justify-center relative rounded-b-md shadow-md z-10 overflow-hidden ${bodyColorClass} border-t border-black/50`}>
                <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/30"></div>
                <span className="font-extrabold text-[11px] sm:text-[14px] text-black drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] z-10 relative">
                    {baseNum}
                </span>
            </div>
        </div>
    );
};

const WisdomOverlay = ({
    onPencilClick,
    onLetterClick,
    isFlipped,
    onFlipChange,
    assignedChartData,
    onActiveDayChange,
    onPlayBookItem,
    activePlayingBook
}) => {
    const [texts, setTexts] = useState({
        W: 'ISDOM OF GOD',
        I: 'MAGINATION',
        S: 'CRIPTURES TO PRAYER',
        D: 'AILY GROWING IN GODLINESS',
        O: "BEDIENCE TO GOD'S WILL",
        M: "EDITATING ON GOD'S CHARACTER"
    });
    const [activeSquare, setActiveSquare] = useState(null);
    const [pencilTextColor, setPencilTextColor] = useState('#ffffff');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSliderMode, setIsSliderMode] = useState(false);
    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
    const popupRef = useRef(null);
    const backContentRef = useRef(null);
    const [stageWidth, setStageWidth] = useState(
        typeof window !== 'undefined' ? Math.min(460, Math.round(window.innerWidth * 0.9)) : 460
    );
    const [backHeight, setBackHeight] = useState(370);
    const [isMobile, setIsMobile] = useState(
        typeof window !== 'undefined' ? window.innerWidth < 640 : false
    );

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 640);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const frontHeight = isMobile ? 315 : 336;
    const backZoom = isMobile ? 1 : Math.min(0.56, stageWidth / 1060);
    const tz = Math.ceil(stageWidth / 2);

    useEffect(() => {
        if (!popupRef.current) return;
        const updateStageWidth = () => {
            if (popupRef.current) {
                const w = popupRef.current.offsetWidth || 460;
                setStageWidth(w);
            }
        };
        updateStageWidth();
        const ro = new ResizeObserver(updateStageWidth);
        ro.observe(popupRef.current);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        if (!backContentRef.current) return;
        const updateBackHeight = () => {
            if (backContentRef.current) {
                const rawH = backContentRef.current.offsetHeight || 660;
                if (isMobile) {
                    const maxMobileH = Math.max(360, Math.floor((window.innerHeight || 720) * 0.56));
                    setBackHeight(Math.min(Math.max(rawH, 360), maxMobileH));
                } else {
                    const scaledH = Math.ceil(rawH * backZoom);
                    if (scaledH > 220) setBackHeight(scaledH);
                }
            }
        };
        updateBackHeight();
        const ro = new ResizeObserver(updateBackHeight);
        ro.observe(backContentRef.current);
        return () => ro.disconnect();
    }, [backZoom, isMobile, assignedChartData]);

    const wisdomItems = [
        { letter: 'W', color: '#8e2b8c', key: 'W' },
        { letter: 'I', color: '#294291', key: 'I' },
        { letter: 'S', color: '#86c5f7', key: 'S' },
        { letter: 'D', color: '#38b948', key: 'D' },
        { letter: 'O', color: '#e3242b', key: 'O' },
        { letter: 'M', color: '#ed9b26', key: 'M' }
    ];

    useEffect(() => {
        if (isSliderMode && activeSquare) {
            const idx = wisdomItems.findIndex(i => i.key === activeSquare);
            if (idx !== -1 && idx !== currentSlideIndex) {
                setCurrentSlideIndex(idx);
            }
        }
    }, [activeSquare, isSliderMode]);

    useEffect(() => {
        let interval;
        if (isSliderMode && !activeSquare) {
            interval = setInterval(() => {
                setCurrentSlideIndex((prev) => (prev < wisdomItems.length - 1 ? prev + 1 : 0));
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isSliderMode, activeSquare, currentSlideIndex]);

    return (
        <div
            ref={popupRef}
            className="relative mx-auto w-full"
            style={{
                height: `${isFlipped ? backHeight : frontHeight}px`,
                perspective: isMobile ? '1200px' : '1800px',
                perspectiveOrigin: '50% 50%',
                transition: 'height 0.75s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
        >
            {/* Single Rigid 3D Cube Container (constant width & constant tz throughout rotation) */}
            <div
                className="relative w-full h-full"
                style={{
                    transformStyle: 'preserve-3d',
                    WebkitTransformStyle: 'preserve-3d',
                    transform: isFlipped
                        ? `translateZ(-${tz}px) rotateY(-90deg)`
                        : `translateZ(-${tz}px) rotateY(0deg)`,
                    transition: 'transform 0.75s cubic-bezier(0.4, 0, 0.2, 1)',
                    willChange: 'transform'
                }}
            >
                {/* FRONT FACE (Pencils + WISDOM centered cleanly inside the SHEMA player screen) */}
                <div
                    className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none"
                    style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transform: `rotateY(0deg) translateZ(${tz}px)`,
                        opacity: isFlipped ? 0 : 1,
                        transition: isFlipped ? 'opacity 0.1s ease 0.65s' : 'opacity 0.08s ease 0s',
                        zIndex: isFlipped ? 0 : 10
                    }}
                >
                    <div
                        className="w-full max-w-[460px] h-[315px] sm:h-[336px] bg-white flex flex-col pt-1 sm:pt-1.5 pb-1.5 sm:pb-2 px-1 rounded-xl overflow-hidden border border-[#d6d0c4] shadow-[inset_0_1px_3px_rgba(0,0,0,0.06),0_2px_10px_rgba(0,0,0,0.08)]"
                        style={{ pointerEvents: isFlipped ? 'none' : 'auto' }}
                    >
                    {/* Pencils Row */}
                    <div className="flex px-0.5 sm:px-1 gap-[2px] sm:gap-1 h-[138px] sm:h-[154px] pb-1 w-full justify-between items-stretch">
                        <Pencil label="FAMILY" baseNum="1" bodyColorClass="bg-[#00c0ff]" tipColorClass="text-[#00c0ff]" textColor={pencilTextColor} onClick={onPencilClick} />
                        <DividerBox letter="W" letterColor="text-[#8e2b8c]" num="1" onClick={(c) => { onLetterClick(c); setActiveSquare(prev => prev === 'W' ? null : 'W'); }} />

                        <Pencil label="FINANCE" baseNum="2" bodyColorClass="bg-[#00a638]" tipColorClass="text-[#00a638]" textColor={pencilTextColor} onClick={onPencilClick} />
                        <DividerBox letter="I" letterColor="text-[#294291]" num="2" onClick={(c) => { onLetterClick(c); setActiveSquare(prev => prev === 'I' ? null : 'I'); }} />

                        <Pencil label="GOVERNMENT" baseNum="3" bodyColorClass="bg-[#3340cd]" tipColorClass="text-[#3340cd]" textColor={pencilTextColor} onClick={onPencilClick} />
                        <DividerBox letter="S" letterColor="text-[#86c5f7]" num="3" onClick={(c) => { onLetterClick(c); setActiveSquare(prev => prev === 'S' ? null : 'S'); }} />

                        <Pencil label="SPIRITUALITY" baseNum="4" bodyColorClass="bg-[#fafa33]" tipColorClass="text-[#fafa33]" textColor={pencilTextColor} onClick={onPencilClick} />
                        <DividerBox letter="D" letterColor="text-[#38b948]" num="4" onClick={(c) => { onLetterClick(c); setActiveSquare(prev => prev === 'D' ? null : 'D'); }} />

                        <Pencil label="TALENT" baseNum="5" bodyColorClass="bg-[#bb43b1]" tipColorClass="text-[#bb43b1]" textColor={pencilTextColor} onClick={onPencilClick} />
                        <DividerBox letter="O" letterColor="text-[#e3242b]" num="5" onClick={(c) => { onLetterClick(c); setActiveSquare(prev => prev === 'O' ? null : 'O'); }} />

                        <Pencil label="TRAINING" baseNum="6" bodyColorClass="bg-[#fe6d01]" tipColorClass="text-[#fe6d01]" textColor={pencilTextColor} onClick={onPencilClick} />
                        <DividerBox letter="M" letterColor="text-[#ed9b26]" num="6" onClick={(c) => { onLetterClick(c); setActiveSquare(prev => prev === 'M' ? null : 'M'); }} />

                        <Pencil label="SERVICE" baseNum="7" bodyColorClass="bg-[#fe0005]" tipColorClass="text-[#fe0005]" textColor={pencilTextColor} onClick={onPencilClick} />
                    </div>

                    {/* TRANSFORMATION bar */}
                    <div className="w-full bg-black py-0.5 sm:py-0 text-white flex justify-between items-center px-[6px] sm:px-[12px] font-black text-[10.5px] sm:text-[14px] mx-0 drop-shadow-md z-10 shrink-0 mb-0">
                        {'TRANSFORMATION'.split('').map((char, i) => (
                            <span key={i}>{char}</span>
                        ))}
                    </div>

                    {/* Content Area (no scrollbar, matches SMT page player popup) */}
                    <div className="px-2 sm:px-2.5 pt-1 sm:pt-1.5 pb-1 flex flex-col justify-between font-bold font-serif whitespace-nowrap bg-white overflow-hidden w-full flex-1 min-h-0 gap-0 relative">
                        {/* Three-line Menu Icon with generous gap left of the 'i' Info Mark */}
                        <div className="absolute top-1 sm:top-1.5 right-[44px] sm:right-[52px] z-30">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                                    className="flex items-center justify-center w-6 h-6 sm:w-5 sm:h-5 cursor-pointer focus:outline-none bg-transparent border-0 p-0 touch-manipulation"
                                    title="Menu"
                                >
                                    <i className={`pi ${isMenuOpen ? 'pi-times' : 'pi-bars'} text-black hover:text-gray-700 transition-colors`} style={{ fontSize: '15px' }}></i>
                                </button>
                                {isMenuOpen && (
                                    <div className="absolute right-0 top-6 bg-white border border-gray-200 shadow-xl rounded-md w-44 sm:w-48 py-1 z-40 overflow-hidden transform origin-top-right transition-all">
                                        <label className="w-full text-left px-3 py-2 text-[11px] font-bold text-gray-700 hover:bg-gray-100 flex items-center gap-2 cursor-pointer transition-colors relative mb-0">
                                            <i className="pi pi-palette" style={{ fontSize: '12px' }}></i>
                                            <span>Change Color</span>
                                            <input
                                                type="color"
                                                value={pencilTextColor}
                                                onChange={(e) => setPencilTextColor(e.target.value)}
                                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsSliderMode(!isSliderMode);
                                                setIsMenuOpen(false);
                                            }}
                                            className="w-full text-left px-3 py-2 text-[11px] font-bold text-gray-700 hover:bg-gray-100 flex items-center gap-2 transition-colors border-t border-gray-100 bg-transparent border-x-0 border-b-0 cursor-pointer"
                                        >
                                            <i className={isSliderMode ? 'pi pi-list' : 'pi pi-images'} style={{ fontSize: '12px' }}></i>
                                            <span>{isSliderMode ? 'Change to List Mode' : 'Change to Slider Mode'}</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 'i' Info Mark aligned directly beneath 'N' in TRANSFORMATION to 3D cube-flip */}
                        <div className="absolute top-1 sm:top-1.5 right-[5px] sm:right-[7px] z-30">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsMenuOpen(false);
                                    onFlipChange(true);
                                }}
                                className="flex items-center justify-center w-6 h-6 sm:w-5 sm:h-5 cursor-pointer focus:outline-none bg-transparent border-0 p-0 touch-manipulation"
                                title="View Assigned Reading Plan Chart"
                            >
                                <i className="pi pi-info-circle text-black hover:text-blue-600 transition-colors" style={{ fontSize: '15px' }}></i>
                            </button>
                        </div>

                        {!isSliderMode ? (
                            wisdomItems.map((item, idx) => (
                                <div
                                    key={item.key}
                                    className="flex items-center gap-0.5 sm:gap-1 border-2 rounded py-0 px-0.5 sm:px-1 transition-all mr-[70px] sm:mr-[80px]"
                                    style={{ borderColor: activeSquare === item.key ? item.color : 'transparent' }}
                                >
                                    <span className="text-black text-[10.5px] sm:text-[13px] font-black flex-shrink-0 leading-none">{idx + 1}.</span>
                                    <span
                                        onClick={() => { setActiveSquare(item.key); onLetterClick(item.color); }}
                                        style={{ color: item.color }}
                                        className="text-[14px] sm:text-[17px] font-black leading-none drop-shadow-sm cursor-pointer flex-shrink-0 px-0.5 touch-manipulation"
                                    >
                                        {item.letter}
                                    </span>
                                    <input
                                        type="text"
                                        value={texts[item.key]}
                                        onChange={(e) => setTexts({ ...texts, [item.key]: e.target.value })}
                                        className="text-black text-[9.5px] sm:text-[12px] font-black uppercase tracking-normal bg-transparent outline-none flex-grow min-w-0 leading-none border-0"
                                    />
                                </div>
                            ))
                        ) : (
                            <div className="flex-grow flex items-center justify-center relative w-full h-full border-2 border-gray-100 rounded-lg overflow-hidden bg-white shadow-inner">
                                <div className="w-full h-full relative" style={{ perspective: '1000px' }}>
                                    {wisdomItems.map((item, idx) => (
                                        <div
                                            key={item.key}
                                            className="absolute inset-0 flex flex-col justify-center items-center transition-all duration-500 ease-in-out px-6"
                                            style={{
                                                transform: `translateX(${(idx - currentSlideIndex) * 100}%)`,
                                                opacity: idx === currentSlideIndex ? 1 : 0,
                                                pointerEvents: idx === currentSlideIndex ? 'auto' : 'none'
                                            }}
                                        >
                                            <div className="flex items-center justify-center w-full max-w-full">
                                                <div
                                                    className="flex items-center justify-center w-max max-w-full border-2 rounded py-1 px-3 transition-colors duration-300"
                                                    style={{ borderColor: activeSquare === item.key ? item.color : 'transparent' }}
                                                >
                                                    <div
                                                        className="text-[40px] sm:text-[50px] font-black drop-shadow-md cursor-pointer transition-transform hover:scale-105 leading-none pr-[2px]"
                                                        style={{ color: item.color }}
                                                        onClick={() => { onLetterClick(item.color); setActiveSquare(prev => prev === item.key ? null : item.key); }}
                                                    >
                                                        {item.letter}
                                                    </div>
                                                    <input
                                                        type="text"
                                                        value={texts[item.key]}
                                                        onChange={(e) => setTexts({ ...texts, [item.key]: e.target.value })}
                                                        className={`text-black font-black uppercase bg-transparent outline-none leading-tight text-left transition-all border-0 ${['M', 'D'].includes(item.key) ? 'text-[12px] sm:text-[14px] tracking-normal' : 'text-[14px] sm:text-[16px] tracking-widest'}`}
                                                        style={{ width: `calc(${texts[item.key].length * 1.4}ch + 3rem)`, minWidth: '50px', maxWidth: '90%' }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                                    {wisdomItems.map((_, idx) => (
                                        <button
                                            type="button"
                                            key={idx}
                                            onClick={() => setCurrentSlideIndex(idx)}
                                            className={`w-2 h-2 rounded-full transition-all duration-300 focus:outline-none border-0 p-0 cursor-pointer ${idx === currentSlideIndex ? 'bg-gray-800 scale-125' : 'bg-gray-300 hover:bg-gray-400'}`}
                                        ></button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    </div>
                </div>

                {/* BACK FACE (Full-size Assigned Chart on Desktop; Touch-Scrollable Native Mobile Layout on Phones) */}
                <div
                    className={`absolute inset-0 w-full h-full flex ${isMobile ? 'items-start' : 'items-center'} justify-center`}
                    style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transform: `rotateY(90deg) translateZ(${tz}px)`,
                        opacity: isFlipped ? 1 : 0,
                        transition: isFlipped ? 'opacity 0.08s ease 0s' : 'opacity 0.1s ease 0.65s',
                        pointerEvents: isFlipped ? 'auto' : 'none',
                        zIndex: isFlipped ? 10 : 0
                    }}
                >
                    <div
                        className={
                            isMobile
                                ? 'w-full h-full overflow-y-auto overscroll-contain rounded-[24px]'
                                : 'flex items-end justify-center'
                        }
                    >
                        <div
                            ref={backContentRef}
                            className={isMobile ? 'w-full' : 'w-[1060px] shrink-0'}
                            style={isMobile ? undefined : { zoom: backZoom }}
                        >
                            <ReadingPlanStudentView
                                embeddedMode={true}
                                embeddedChartData={assignedChartData}
                                onFlipBack={() => onFlipChange(false)}
                                onActiveDayChange={onActiveDayChange}
                                onPlayBookItem={onPlayBookItem}
                                activePlayingBook={activePlayingBook}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const formatTrackTime = (sec) => {
    if (!sec || isNaN(sec) || !isFinite(sec)) return '0:00';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const AUDIO_EXT_REGEX = /\.(mp3|wav|m4a|aac|ogg|flac|wma|opus)(\?.*)?$/i;

const extractFirstAudioUrl = (rawAudio) => {
    if (!rawAudio) return null;
    const isPlayableAudio = (u) => typeof u === 'string' && AUDIO_EXT_REGEX.test(u.trim());
    try {
        const parsed = JSON.parse(rawAudio);
        if (Array.isArray(parsed)) {
            for (const entry of parsed) {
                const candidate = typeof entry === 'string' ? entry : entry?.url || '';
                if (isPlayableAudio(candidate)) return candidate.trim();
            }
            return null;
        }
    } catch {
        return isPlayableAudio(rawAudio) ? rawAudio.trim() : null;
    }
    return isPlayableAudio(rawAudio) ? rawAudio.trim() : null;
};

const explodeBookEntries = (str, booksDB) => {
    if (!str) return [];
    const results = [];
    const parts = String(str).split(',').map(s => s.trim()).filter(Boolean);
    const resolveBookName = (abbr) => {
        const clean = abbr.trim().toUpperCase();
        const found = (booksDB || []).find(b =>
            (b.short_form || '').trim().toUpperCase() === clean ||
            (b.name || '').trim().toUpperCase() === clean
        );
        return found ? found.name.trim().toUpperCase() : clean;
    };

    parts.forEach(part => {
        const rangeMatch = part.match(/^(.+?)\s+(\d+)\s*[-–—]\s*(\d+)$/);
        const singleMatch = part.match(/^(.+?)\s+(\d+)$/);
        if (rangeMatch) {
            const bName = resolveBookName(rangeMatch[1]);
            const from = parseInt(rangeMatch[2], 10);
            const to = parseInt(rangeMatch[3], 10);
            for (let ch = from; ch <= to; ch++) {
                results.push({ bookName: bName, chapterNumber: ch });
            }
        } else if (singleMatch) {
            const bName = resolveBookName(singleMatch[1]);
            results.push({ bookName: bName, chapterNumber: parseInt(singleMatch[2], 10) });
        }
    });
    return results;
};

const Shema3DDeviceShell = ({ children, expanded = false }) => {
    const frontRef = useRef(null);
    const [dims, setDims] = useState({ w: 498, h: 214 });

    useEffect(() => {
        if (!frontRef.current) return;
        const measure = () => {
            if (!frontRef.current) return;
            const w = Math.round(frontRef.current.offsetWidth || 466);
            const h = Math.round(frontRef.current.offsetHeight || 214);
            setDims((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(frontRef.current);
        return () => ro.disconnect();
    }, []);

    const isCompact = dims.w < 380;
    const D = isCompact ? 15 : 22; // 3D extrusion depth (+D right, -D up)
    const R = isCompact ? 18 : 24; // Exact corner radius shared by SVG hull & HTML front faceplate
    const W = dims.w;
    const H = dims.h;
    const totalW = W + D;
    const totalH = H + D;
    const t = Number((R * (1 - Math.SQRT1_2)).toFixed(3)); // Exact 45-degree tangent offset on corner arcs

    // Mathematically G1-smooth (tangent-continuous) 3D extruded rounded-rectangle silhouette
    const hullPath = [
        `M ${t} ${D + t}`,
        `L ${D + t} ${t}`,
        `A ${R} ${R} 0 0 1 ${D + R} 0`,
        `L ${W + D - R} 0`,
        `A ${R} ${R} 0 0 1 ${W + D} ${R}`,
        `L ${W + D} ${H - R}`,
        `A ${R} ${R} 0 0 1 ${W + D - t} ${H - t}`,
        `L ${W - t} ${H + D - t}`,
        `A ${R} ${R} 0 0 1 ${W - R} ${H + D}`,
        `L ${R} ${H + D}`,
        `A ${R} ${R} 0 0 1 0 ${H + D - R}`,
        `L 0 ${D + R}`,
        `A ${R} ${R} 0 0 1 ${t} ${D + t}`,
        'Z'
    ].join(' ');

    // Wood cap region: covers the entire top 3D wood plane & wraps smoothly around the top-right shoulder down to the exact 45° wood-to-white seam
    const woodCapPath = `M 0 0 L ${totalW} 0 L ${totalW} ${R + 2} L ${W} ${D + R + 2} L 0 ${D + R + 2} Z`;
    // Right shoulder wood shading overlay (slightly darker warm maple where the wood curves vertically down the right side)
    const rightWoodShoulderPath = `M ${W - t} ${D + t} L ${W + D - t} ${t} L ${totalW} ${R + 2} L ${W} ${D + R + 2} Z`;

    const portCenterX = W + D * 0.52;
    const portCenterY = D + R + (H - R * 2) * 0.48;

    return (
        <div
            className={`w-full ${
                expanded ? 'max-w-[660px]' : 'max-w-[520px]'
            } pb-[12px] sm:pb-[16px] select-none transition-[max-width] duration-700 ease-in-out`}
        >
            <div
                className="relative w-full"
                style={{
                    paddingTop: `${D}px`,
                    paddingRight: `${D}px`
                }}
            >
                {/* Wide Directional Studio Cast Shadow on the Page Surface */}
                <div
                    className="pointer-events-none absolute -left-[6%] right-[4%] -bottom-[20px] sm:-bottom-[24px] h-[28px] sm:h-[36px] rounded-[50%]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 45% 50%, rgba(56, 42, 26, 0.30) 0%, rgba(56, 42, 26, 0.14) 50%, transparent 76%)',
                        filter: 'blur(9px)'
                    }}
                />
                {/* Tight Grounded Contact Shadow directly beneath the Standing Base */}
                <div
                    className="pointer-events-none absolute left-[3%] -bottom-[8px] sm:-bottom-[10px] h-[13px] sm:h-[15px] rounded-[50%]"
                    style={{
                        right: `${D + 4}px`,
                        background:
                            'radial-gradient(ellipse at center, rgba(35, 25, 14, 0.46) 0%, rgba(35, 25, 14, 0.18) 58%, transparent 82%)',
                        filter: 'blur(4px)'
                    }}
                />

                {/* Pixel-Exact 3D Extruded Rounded-Rectangle Shell (Zero Corner Gaps or Misalignment) */}
                <svg
                    className="pointer-events-none absolute top-0 left-0 z-0 overflow-visible"
                    width={totalW}
                    height={totalH}
                    viewBox={`0 0 ${totalW} ${totalH}`}
                    aria-hidden="true"
                >
                    <defs>
                        <clipPath id="shema3dHullClip">
                            <path d={hullPath} />
                        </clipPath>
                        <linearGradient id="shemaSideWhiteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#f3f0ea" />
                            <stop offset="52%" stopColor="#e5e1d9" />
                            <stop offset="100%" stopColor="#cfc9be" />
                        </linearGradient>
                        <linearGradient id="shemaWoodTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#9c4f18" />
                            <stop offset="16%" stopColor="#d17c2f" />
                            <stop offset="38%" stopColor="#e09242" />
                            <stop offset="62%" stopColor="#c26b22" />
                            <stop offset="84%" stopColor="#dc8c3c" />
                            <stop offset="100%" stopColor="#a8561b" />
                        </linearGradient>
                        <linearGradient id="shemaWoodDepthGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#ffd7a0" stopOpacity="0.22" />
                            <stop offset="48%" stopColor="#b85d19" stopOpacity="0.06" />
                            <stop offset="100%" stopColor="#4f2005" stopOpacity="0.38" />
                        </linearGradient>
                        <linearGradient id="shemaWoodShoulderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#c46c22" />
                            <stop offset="50%" stopColor="#964914" />
                            <stop offset="100%" stopColor="#6c3009" />
                        </linearGradient>
                        <pattern id="shemaWoodGrain" width="72" height="14" patternUnits="userSpaceOnUse">
                            <path d="M 0 2.5 Q 18 1.2, 36 2.7 T 72 2.5" fill="none" stroke="#4d1f05" strokeOpacity="0.24" strokeWidth="1.2" />
                            <path d="M 0 6 Q 22 7.2, 44 5.6 T 72 6" fill="none" stroke="#f7be76" strokeOpacity="0.24" strokeWidth="0.9" />
                            <path d="M 0 9.5 Q 16 8.4, 34 9.8 T 72 9.5" fill="none" stroke="#5c2607" strokeOpacity="0.20" strokeWidth="1.1" />
                            <path d="M 0 12.5 Q 24 13.4, 48 12.1 T 72 12.5" fill="none" stroke="#3d1703" strokeOpacity="0.16" strokeWidth="0.85" />
                        </pattern>
                    </defs>

                    <g clipPath="url(#shema3dHullClip)">
                        {/* 1. Matte Pearl-White Extruded Right Side Wall */}
                        <path d={hullPath} fill="url(#shemaSideWhiteGrad)" />

                        {/* 2. Rich Warm Amber-Teak Wood Top Surface & Curved Shoulder */}
                        <path d={woodCapPath} fill="url(#shemaWoodTopGrad)" />
                        <path d={woodCapPath} fill="url(#shemaWoodDepthGrad)" />
                        <path d={woodCapPath} fill="url(#shemaWoodGrain)" />
                        <path d={rightWoodShoulderPath} fill="url(#shemaWoodShoulderGrad)" opacity="0.92" />
                        <path d={rightWoodShoulderPath} fill="url(#shemaWoodGrain)" />

                        {/* Subtle Seam Line where Wood Shoulder Meets White Side Wall */}
                        <line
                            x1={W}
                            y1={D + R + 2}
                            x2={totalW}
                            y2={R + 2}
                            stroke="#6e320b"
                            strokeOpacity="0.6"
                            strokeWidth="1.1"
                        />

                        {/* Warm Satin Specular Highlight Along Top Back Wood Edge */}
                        <line
                            x1={D + R}
                            y1="1.2"
                            x2={W + D - R}
                            y2="1.2"
                            stroke="#ffd9a6"
                            strokeOpacity="0.58"
                            strokeWidth="1.4"
                        />

                        {/* Tactile Recessed White Power Slider Switch on Top Wood Surface */}
                        <g transform={`translate(${D + (isCompact ? 34 : 48)}, ${D * 0.45}) skewX(-45)`}>
                            <rect
                                x="0"
                                y={isCompact ? -3 : -4}
                                width={isCompact ? 28 : 36}
                                height={isCompact ? 6 : 8}
                                rx={isCompact ? 3 : 4}
                                fill="#471d05"
                                fillOpacity="0.82"
                            />
                            <rect
                                x="2"
                                y={isCompact ? -2.2 : -3}
                                width={isCompact ? 12 : 15}
                                height={isCompact ? 4.4 : 6}
                                rx={isCompact ? 2.2 : 3}
                                fill="#fdfcf9"
                                stroke="#cfc5b8"
                                strokeWidth="0.6"
                            />
                        </g>

                        {/* Recessed USB-C Port & Pinhole on the 3D Extruded Right Side Wall */}
                        <g transform={`translate(${portCenterX}, ${portCenterY}) skewY(-45)`}>
                            <rect
                                x={isCompact ? -2.8 : -3.8}
                                y={isCompact ? -9 : -12}
                                width={isCompact ? 5.6 : 7.6}
                                height={isCompact ? 18 : 24}
                                rx={isCompact ? 2.8 : 3.8}
                                fill="#232220"
                                stroke="#aba59b"
                                strokeWidth="1"
                            />
                            <rect
                                x={isCompact ? -0.9 : -1.1}
                                y={isCompact ? -5.5 : -7.5}
                                width={isCompact ? 1.8 : 2.2}
                                height={isCompact ? 11 : 15}
                                rx="1"
                                fill="#69655e"
                            />
                            {/* Tiny Reset / Mic Pinhole Dot below USB-C Port */}
                            <circle
                                cx="0"
                                cy={isCompact ? 16 : 21}
                                r={isCompact ? 1.4 : 1.8}
                                fill="#3e3b37"
                            />
                        </g>
                    </g>

                    {/* Crisp Outer Contour Rim on the 3D Shell */}
                    <path
                        d={hullPath}
                        fill="none"
                        stroke="#c7b8a3"
                        strokeOpacity="0.65"
                        strokeWidth="1"
                    />
                </svg>

                {/* Pure Matte Pearl-White Molded Front Faceplate (matches exact SVG radius R with 0px misalignment) */}
                <div
                    ref={frontRef}
                    className="relative z-10 w-full overflow-hidden border border-[#e3dfd7]"
                    style={{
                        borderRadius: `${R}px`,
                        background: 'linear-gradient(160deg, #ffffff 0%, #f9f8f4 54%, #edeae3 100%)',
                        boxShadow:
                            'inset 0 2px 4px rgba(255, 255, 255, 0.98), inset 0 -4px 8px rgba(0, 0, 0, 0.05), inset 2px 0 4px rgba(255, 255, 255, 0.85), inset -2px 0 5px rgba(0, 0, 0, 0.04), 0 3px 8px rgba(40, 30, 18, 0.08)'
                    }}
                >
                    {children}
                </div>
            </div>
        </div>
    );
};

export default function SHEMAPlayer() {
    const audioRef = useRef(null);
    const [assignedChartData, setAssignedChartData] = useState(null);
    const [booksDB, setBooksDB] = useState([]);
    const [contentsDB, setContentsDB] = useState([]);
    const [playlist, setPlaylist] = useState([]);
    const [trackIndex, setTrackIndex] = useState(0);
    const [selectedDayNum, setSelectedDayNum] = useState(null);
    const [activePlayingBook, setActivePlayingBook] = useState(null);
    const [bookNotice, setBookNotice] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioProgress, setAudioProgress] = useState(0);
    const [audioDuration, setAudioDuration] = useState(0);
    const [showWisdomOverlay, setShowWisdomOverlay] = useState(false);
    const [isFlipped, setIsFlipped] = useState(false);
    const [playerBgColor, setPlayerBgColor] = useState('#6195df');
    const [playerBorderColor, setPlayerBorderColor] = useState('#000000');
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const playlistRef = useRef(playlist);
    const trackIndexRef = useRef(trackIndex);
    playlistRef.current = playlist;
    trackIndexRef.current = trackIndex;

    useEffect(() => {
        const audio = new Audio();
        audioRef.current = audio;

        const handleTimeUpdate = () => setAudioProgress(audio.currentTime || 0);
        const handleLoadedMetadata = () => setAudioDuration(audio.duration || 0);
        const handleEnded = () => {
            const list = playlistRef.current;
            const idx = trackIndexRef.current;
            if (list.length > 0 && idx + 1 < list.length) {
                const nextIdx = idx + 1;
                setTrackIndex(nextIdx);
                audio.src = list[nextIdx].url;
                audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            } else {
                setIsPlaying(false);
            }
        };

        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('loadedmetadata', handleLoadedMetadata);
        audio.addEventListener('ended', handleEnded);

        return () => {
            audio.pause();
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
            audio.removeEventListener('ended', handleEnded);
        };
    }, []);

    useEffect(() => {
        const loadAssignedAudio = async () => {
            try {
                const base = `http://${window.location.hostname}:8000`;
                const [chartRes, booksRes, contentsRes] = await Promise.all([
                    axios.get(`${base}/api/shema_users/me/chart`, { withCredentials: true }),
                    axios.get(`${base}/api/books/`, { withCredentials: true }),
                    axios.get(`${base}/api/contents/list`, { withCredentials: true })
                ]);

                const fetchedBooks = Array.isArray(booksRes.data) ? booksRes.data : [];
                const fetchedContents = Array.isArray(contentsRes.data) ? contentsRes.data : [];
                setAssignedChartData(chartRes.data || null);
                setBooksDB(fetchedBooks);
                setContentsDB(fetchedContents);

                const rawPayload = chartRes.data?.state_payload || chartRes.data?.payload || '[]';
                let parsedRoot = [];
                try {
                    parsedRoot = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
                } catch {
                    parsedRoot = [];
                }
                const parsedDays = Array.isArray(parsedRoot)
                    ? parsedRoot
                    : Array.isArray(parsedRoot?.payload)
                    ? parsedRoot.payload
                    : Array.isArray(parsedRoot?.fullPlan?.chunks)
                    ? parsedRoot.fullPlan.chunks
                    : [];

                const contentLookup = new Map();
                fetchedContents.forEach(c => {
                    const url = extractFirstAudioUrl(c.audio_url);
                    if (url) {
                        const key = `${(c.book_name || '').trim().toUpperCase()}__${parseInt(c.chapter_number, 10)}`;
                        contentLookup.set(key, `${base}${url}`);
                    }
                });

                const tracks = [];
                const seenKeys = new Set();
                if (Array.isArray(parsedDays)) {
                    parsedDays.forEach(dayObj => {
                        const stringsToScan = [];
                        if (typeof dayObj === 'string') {
                            stringsToScan.push(dayObj);
                        } else if (dayObj && typeof dayObj === 'object') {
                            const subDays = Array.isArray(dayObj.days) ? dayObj.days : [dayObj];
                            subDays.forEach(sd => {
                                if (!sd || typeof sd !== 'object') return;
                                // Prioritize canonical Reading Plan fields in exact reading order
                                ['m1b', 'm2b', 'm3b_morning', 'm3b_evening'].forEach(field => {
                                    if (typeof sd[field] === 'string' && sd[field].trim()) {
                                        stringsToScan.push(sd[field]);
                                    }
                                });
                                Object.entries(sd).forEach(([k, val]) => {
                                    if (['m1b', 'm2b', 'm3b_morning', 'm3b_evening'].includes(k)) return;
                                    if (typeof val === 'string') stringsToScan.push(val);
                                    else if (Array.isArray(val)) {
                                        val.forEach(v => {
                                            if (typeof v === 'string') stringsToScan.push(v);
                                            else if (v && typeof v === 'object') {
                                                if (v.book || v.books) stringsToScan.push(v.book || v.books);
                                                if (v.portion) stringsToScan.push(v.portion);
                                                if (v.text) stringsToScan.push(v.text);
                                            }
                                        });
                                    }
                                });
                            });
                        }

                        stringsToScan.forEach(str => {
                            explodeBookEntries(str, fetchedBooks).forEach(({ bookName, chapterNumber }) => {
                                const key = `${bookName}__${chapterNumber}`;
                                const audioUrl = contentLookup.get(key);
                                if (audioUrl && !seenKeys.has(key)) {
                                    seenKeys.add(key);
                                    tracks.push({
                                        title: `${bookName} ${chapterNumber}`,
                                        url: audioUrl
                                    });
                                }
                            });
                        });
                    });
                }

                if (tracks.length > 0 && audioRef.current) {
                    setPlaylist(tracks);
                    setTrackIndex(0);
                    audioRef.current.src = tracks[0].url;
                }
            } catch (err) {
                console.error('Failed to load SHEMA audio playlist:', err);
            }
        };

        loadAssignedAudio();
    }, []);

    const togglePlay = () => {
        const audio = audioRef.current;
        if (!audio || !audio.src) return;
        if (isPlaying) {
            audio.pause();
            setIsPlaying(false);
        } else {
            audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        }
    };

    const handleSeek = (e) => {
        const audio = audioRef.current;
        if (!audio || !audioDuration) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        audio.currentTime = pct * audioDuration;
        setAudioProgress(audio.currentTime);
    };

    const handleActiveDayChange = useCallback(
        ({ dayNum = null, morningItems = [], eveningItems = [] }) => {
            setSelectedDayNum(dayNum);
            setActivePlayingBook(null);
            setBookNotice(null);
            if (!contentsDB.length || !booksDB.length) return;
            const base = `http://${window.location.hostname}:8000`;
            const contentLookup = new Map();
            contentsDB.forEach(c => {
                const url = extractFirstAudioUrl(c.audio_url);
                if (url) {
                    const key = `${(c.book_name || '').trim().toUpperCase()}__${parseInt(c.chapter_number, 10)}`;
                    contentLookup.set(key, `${base}${url}`);
                }
            });

            const dayTracks = [];
            const seen = new Set();
            [...morningItems, ...eveningItems].forEach(item => {
                if (!item?.book) return;
                explodeBookEntries(item.book, booksDB).forEach(({ bookName, chapterNumber }) => {
                    const key = `${bookName}__${chapterNumber}`;
                    const url = contentLookup.get(key);
                    if (url && !seen.has(key)) {
                        seen.add(key);
                        dayTracks.push({ title: `${bookName} ${chapterNumber}`, url });
                    }
                });
            });

            if (audioRef.current) {
                const wasPlaying = !audioRef.current.paused;
                if (dayTracks.length > 0) {
                    setPlaylist(dayTracks);
                    setTrackIndex(0);
                    audioRef.current.src = dayTracks[0].url;
                    setAudioProgress(0);
                    setAudioDuration(0);
                    if (wasPlaying) {
                        audioRef.current.play().catch(() => setIsPlaying(false));
                    }
                } else {
                    audioRef.current.pause();
                    audioRef.current.removeAttribute('src');
                    audioRef.current.load();
                    setIsPlaying(false);
                    setPlaylist([]);
                    setTrackIndex(0);
                    setAudioProgress(0);
                    setAudioDuration(0);
                }
            }
        },
        [contentsDB, booksDB]
    );

    const handlePlayBookItem = useCallback(
        ({ book }) => {
            if (!book || !audioRef.current) return;

            // Clicking the currently active book toggles play/pause
            if (activePlayingBook === book && audioRef.current.src) {
                if (audioRef.current.paused) {
                    audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
                } else {
                    audioRef.current.pause();
                    setIsPlaying(false);
                }
                return;
            }

            if (!contentsDB.length || !booksDB.length) return;

            const base = `http://${window.location.hostname}:8000`;
            const contentLookup = new Map();
            contentsDB.forEach(c => {
                const url = extractFirstAudioUrl(c.audio_url);
                if (url) {
                    const key = `${(c.book_name || '').trim().toUpperCase()}__${parseInt(c.chapter_number, 10)}`;
                    contentLookup.set(key, `${base}${url}`);
                }
            });

            const itemTracks = [];
            const seen = new Set();
            explodeBookEntries(book, booksDB).forEach(({ bookName, chapterNumber }) => {
                const key = `${bookName}__${chapterNumber}`;
                const url = contentLookup.get(key);
                if (url && !seen.has(key)) {
                    seen.add(key);
                    itemTracks.push({ title: `${bookName} ${chapterNumber}`, url });
                }
            });

            if (itemTracks.length > 0) {
                setBookNotice(null);
                setActivePlayingBook(book);
                setPlaylist(itemTracks);
                setTrackIndex(0);
                audioRef.current.src = itemTracks[0].url;
                setAudioProgress(0);
                setAudioDuration(0);
                audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            } else {
                audioRef.current.pause();
                audioRef.current.removeAttribute('src');
                audioRef.current.load();
                setIsPlaying(false);
                setActivePlayingBook(null);
                setPlaylist([]);
                setTrackIndex(0);
                setAudioProgress(0);
                setAudioDuration(0);
                setBookNotice(`NO AUDIO (${book})`);
            }
        },
        [contentsDB, booksDB, activePlayingBook]
    );

    const handleResetStop = () => {
        const audio = audioRef.current;
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        setIsPlaying(false);
        setActivePlayingBook(null);
        setBookNotice(null);
        setAudioProgress(0);
        setShowWisdomOverlay(false);
        setIsFlipped(false);
    };

    const activeTrackTitle =
        bookNotice ||
        playlist[trackIndex]?.title ||
        (selectedDayNum ? 'NO AUDIO' : 'AUDIO');

    const dayLabel = `DAY ${String(selectedDayNum || 1).padStart(2, '0')}`;
    const shortWeekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const shortMonths = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const rawHours = now.getHours();
    const h12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
    const footerStatusLine = `${dayLabel} ${shortWeekdays[now.getDay()]} ${now.getDate()} ${shortMonths[now.getMonth()]} ${now.getFullYear()} ${h12}:${String(now.getMinutes()).padStart(2, '0')} ${rawHours >= 12 ? 'PM' : 'AM'}`;

    return (
        <div
            className="min-h-[100dvh] flex flex-col overflow-x-hidden"
            style={{
                background: 'linear-gradient(180deg, #fbfaf7 0%, #f4f0e8 60%, #ebe4d8 100%)'
            }}
        >
            {/* Top Bar Menu Only (No Sidebar Menu) */}
            <AdminHeader hideMenuButton={true} />

            {/* Centered Standing 3D SHEMA Audio Player (expands vertically inside the 3D shell when Settings is open) */}
            <main className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-1.5 sm:py-2 relative transition-all duration-300">
                <div className="w-full flex flex-col items-center justify-center">
                    {/* 3D Standing Rectangular SHEMA Portable Audio Player */}
                    <Shema3DDeviceShell expanded={showWisdomOverlay && isFlipped}>
                        {/* Inner 3D Recessed Front Face */}
                        <div
                            className={`px-3 sm:px-5 ${
                                showWisdomOverlay
                                    ? 'pt-2.5 sm:pt-3 pb-2 sm:pb-2.5 gap-2 sm:gap-2'
                                    : 'pt-5 sm:pt-6 pb-3.5 sm:pb-4 gap-3.5 sm:gap-4'
                            } flex flex-col transition-all duration-300`}
                        >
                            {/* Upper Section: Speaker Grille + Centered "SHEMA / 410 / Hear. Obey." Branding */}
                            <div
                                className={`relative flex items-center justify-center ${
                                    showWisdomOverlay
                                        ? 'min-h-[50px] sm:min-h-[56px]'
                                        : 'min-h-[68px] sm:min-h-[78px]'
                                } transition-all duration-300`}
                            >
                                {/* Left Recessed Speaker Dot Matrix (Compact 4x4 on Mobile, 5x5 on Desktop) */}
                                <div
                                    className="grid grid-cols-4 sm:grid-cols-5 gap-[3px] sm:gap-[4px] absolute left-0 top-1/2 -translate-y-1/2 opacity-85"
                                    aria-hidden="true"
                                >
                                    {Array.from({ length: 25 }, (_, i) => (
                                        <span
                                            key={i}
                                            className={`${i >= 16 ? 'hidden sm:inline-block' : 'inline-block'} w-[3px] h-[3px] sm:w-[3.5px] sm:h-[3.5px] rounded-full bg-[#2e2c29] shadow-[inset_0_0.5px_1px_rgba(0,0,0,0.8),0_0.5px_0_rgba(255,255,255,0.85)]`}
                                        />
                                    ))}
                                </div>

                                {/* Center Branding: SHEMA / 410 / Hear. Obey. */}
                                <div className="flex flex-col items-center text-center px-14 sm:px-16">
                                    <span
                                        className={`${
                                            showWisdomOverlay
                                                ? 'text-[18px] sm:text-[23px]'
                                                : 'text-[20px] sm:text-[27px]'
                                        } font-semibold tracking-[0.28em] sm:tracking-[0.34em] pl-[0.28em] sm:pl-[0.34em] text-[#2e2d2a] leading-none transition-all duration-300`}
                                        style={{ textShadow: '0 1px 0 rgba(255, 255, 255, 0.9)' }}
                                    >
                                        SHEMA
                                    </span>
                                    <span
                                        className={`text-[10.5px] sm:text-[11.5px] font-semibold tracking-[0.22em] pl-[0.22em] text-[#706c64] ${
                                            showWisdomOverlay ? 'mt-0.5 sm:mt-1' : 'mt-1 sm:mt-1.5'
                                        } leading-none`}
                                    >
                                        410
                                    </span>
                                    <div
                                        className={`w-[125px] sm:w-[155px] h-[1px] bg-gradient-to-r from-transparent via-[#b5b0a6] to-transparent ${
                                            showWisdomOverlay ? 'my-1' : 'my-1.5 sm:my-2'
                                        }`}
                                    />
                                    <span className="text-[11px] sm:text-[12.5px] font-medium tracking-[0.14em] text-[#59554e] leading-none whitespace-nowrap uppercase">
                                        HEAR. LISTEN. OBEY.
                                    </span>
                                </div>

                                {/* Right Recessed Tactile Circular Button with 3D Green Tick Mark */}
                                <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center">
                                    <button
                                        type="button"
                                        aria-label="Status Check"
                                        title="Verified"
                                        className={`${
                                            showWisdomOverlay
                                                ? 'w-[42px] h-[42px] sm:w-[48px] sm:h-[48px]'
                                                : 'w-[46px] h-[46px] sm:w-[54px] sm:h-[54px]'
                                        } rounded-full p-[3px] flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer border-0 touch-manipulation`}
                                        style={{
                                            background: 'linear-gradient(145deg, #d7d2c9 0%, #eae6df 52%, #fbfaf7 100%)',
                                            boxShadow:
                                                'inset 0 1.5px 3px rgba(0, 0, 0, 0.16), 0 1px 1px rgba(255, 255, 255, 0.92)'
                                        }}
                                    >
                                        <span
                                            className="w-full h-full rounded-full flex items-center justify-center border border-[#726e66]/70"
                                            style={{
                                                background:
                                                    'radial-gradient(circle at 38% 32%, #faf9f6 0%, #efece6 58%, #e4e0d8 100%)',
                                                boxShadow:
                                                    'inset 0 1.5px 2px rgba(255, 255, 255, 0.95), inset 0 -1.5px 3px rgba(0, 0, 0, 0.09), 0 1px 2px rgba(0, 0, 0, 0.14)'
                                            }}
                                        >
                                            <svg
                                                viewBox="0 0 56 56"
                                                className="w-[62%] h-[62%] overflow-visible"
                                                aria-hidden="true"
                                            >
                                                <defs>
                                                    <linearGradient id="shemaTick3dBody" x1="15%" y1="15%" x2="85%" y2="85%">
                                                        <stop offset="0%" stopColor="#6ed81e" />
                                                        <stop offset="42%" stopColor="#35990b" />
                                                        <stop offset="100%" stopColor="#195904" />
                                                    </linearGradient>
                                                    <linearGradient id="shemaTick3dBase" x1="0%" y1="0%" x2="100%" y2="100%">
                                                        <stop offset="0%" stopColor="#1b5c05" />
                                                        <stop offset="100%" stopColor="#0c2e01" />
                                                    </linearGradient>
                                                    <linearGradient id="shemaTick3dGloss" x1="15%" y1="10%" x2="85%" y2="75%">
                                                        <stop offset="0%" stopColor="#e8ffad" stopOpacity="0.92" />
                                                        <stop offset="55%" stopColor="#a7f257" stopOpacity="0.45" />
                                                        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
                                                    </linearGradient>
                                                    <filter id="shemaTick3dShadow" x="-25%" y="-25%" width="150%" height="150%">
                                                        <feDropShadow dx="1" dy="2.5" stdDeviation="1.8" floodColor="#103603" floodOpacity="0.42" />
                                                    </filter>
                                                </defs>
                                                {/* Grounded 3D extruded dark-green underside */}
                                                <path
                                                    d="M 13 28.5 L 23.5 39 L 43.5 16.5"
                                                    fill="none"
                                                    stroke="url(#shemaTick3dBase)"
                                                    strokeWidth="8.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    transform="translate(1.2, 2.1)"
                                                    filter="url(#shemaTick3dShadow)"
                                                />
                                                {/* Main glossy 3D emerald green body */}
                                                <path
                                                    d="M 13 28.5 L 23.5 39 L 43.5 16.5"
                                                    fill="none"
                                                    stroke="url(#shemaTick3dBody)"
                                                    strokeWidth="8.2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                                {/* Upper-left cylindrical specular highlight ridge */}
                                                <path
                                                    d="M 13 28.5 L 23.5 39 L 43.5 16.5"
                                                    fill="none"
                                                    stroke="url(#shemaTick3dGloss)"
                                                    strokeWidth="2.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    transform="translate(-0.8, -1.1)"
                                                />
                                            </svg>
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Middle Section (Embedded Inside the SHEMA Player Screen below "Hear. Obey."): Pencils & WISDOM / Flipped Chart */}
                            {showWisdomOverlay && (
                                <div className="w-full flex justify-center">
                                    <WisdomOverlay
                                        onPencilClick={(color) => setPlayerBgColor(color)}
                                        onLetterClick={(color) => setPlayerBorderColor(color)}
                                        isFlipped={isFlipped}
                                        onFlipChange={setIsFlipped}
                                        assignedChartData={assignedChartData}
                                        onActiveDayChange={handleActiveDayChange}
                                        onPlayBookItem={handlePlayBookItem}
                                        activePlayingBook={isPlaying ? activePlayingBook : null}
                                    />
                                </div>
                            )}

                            {/* Lower Section: SMT Style Audio Player Seated Inside the 3D Rectangle */}
                            <div
                                className={`w-full max-w-[540px] mx-auto ${
                                    showWisdomOverlay ? 'h-[44px] sm:h-[46px]' : 'h-[50px] sm:h-[52px]'
                                } border-[4px] sm:border-[5px] shadow-[0_5px_14px_rgba(0,0,0,0.2),inset_0_1px_2px_rgba(255,255,255,0.35)] flex items-center px-3.5 sm:px-5 transition-all duration-300 rounded-full`}
                                style={{ backgroundColor: playerBgColor, borderColor: playerBorderColor }}
                            >
                                {/* Left Side: Play / Pause Button */}
                                <button
                                    type="button"
                                    onClick={togglePlay}
                                    className="outline-none mr-1.5 sm:mr-2.5 w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center shrink-0 bg-transparent border-0 p-0 cursor-pointer touch-manipulation"
                                    style={{ color: '#000000' }}
                                    title={isPlaying ? 'Pause' : 'Play'}
                                >
                                    {isPlaying ? (
                                        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" style={{ fill: '#000000', stroke: '#000000' }}>
                                            <rect x="6" y="4" width="4" height="16" rx="0.5" style={{ fill: '#000000', stroke: '#000000' }} />
                                            <rect x="14" y="4" width="4" height="16" rx="0.5" style={{ fill: '#000000', stroke: '#000000' }} />
                                        </svg>
                                    ) : (
                                        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" style={{ fill: '#000000', stroke: '#000000' }}>
                                            <path d="M6 4l14 8-14 8z" style={{ fill: '#000000', stroke: '#000000' }} />
                                        </svg>
                                    )}
                                </button>

                                {/* Center Column: Scrubber & Text Row */}
                                <div className="flex-1 flex flex-col justify-center gap-0.5 mx-1 sm:mx-2 relative top-0 min-w-0">
                                    <div
                                        className="w-[98%] mx-auto py-2 -my-2 cursor-pointer touch-manipulation"
                                        onClick={handleSeek}
                                    >
                                        <div className="w-full h-[3.5px] sm:h-[3px] bg-[#e4baaf]/70 rounded-full relative hover:h-[4px] transition-all">
                                            <div
                                                className="absolute top-0 left-0 h-full bg-[#fe8b80] rounded-full drop-shadow-sm transition-all pointer-events-none"
                                                style={{ width: `${audioDuration ? (audioProgress / audioDuration) * 100 : 0}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center w-full text-black font-bold text-[10.5px] sm:text-[12px] tracking-wide mt-0.5 select-none pointer-events-none leading-none">
                                        <span className="font-black shrink-0">{formatTrackTime(audioProgress)}</span>
                                        <span className="text-[10.5px] sm:text-[12px] uppercase tracking-wider sm:tracking-widest leading-none drop-shadow-sm truncate px-1.5 sm:px-2 flex-1 text-center font-black">
                                            {activeTrackTitle}
                                        </span>
                                        <span className="font-black shrink-0">{formatTrackTime(audioDuration)}</span>
                                    </div>
                                </div>

                                {/* Right Side: Settings & Reset/Stop */}
                                <div className="flex items-center gap-0 sm:gap-0.5 ml-1.5 sm:ml-2.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowWisdomOverlay(prev => {
                                                if (prev) setIsFlipped(false);
                                                return !prev;
                                            });
                                        }}
                                        className="hover:rotate-90 transition-all duration-300 outline-none w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center relative bg-transparent border-0 p-0 cursor-pointer touch-manipulation"
                                        style={{ color: '#000000' }}
                                        title="Player Settings"
                                    >
                                        <i className="pi pi-cog text-[18px]" style={{ color: '#000000' }}></i>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResetStop}
                                        className="text-black outline-none w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center sm:ml-0.5 bg-transparent border-0 p-0 cursor-pointer touch-manipulation"
                                        title="Stop / Reset"
                                    >
                                        <i className="pi pi-times-circle text-[18px]" style={{ color: '#000000' }}></i>
                                    </button>
                                </div>
                            </div>

                            {/* Day + Live Current Date & Time Below Audio Player Bar */}
                            <div className="w-full text-center leading-none select-none">
                                <span className="text-[11px] sm:text-[13px] font-bold tracking-[0.14em] uppercase text-[#45413b]">
                                    {footerStatusLine}
                                </span>
                            </div>
                        </div>
                    </Shema3DDeviceShell>
                </div>
            </main>
        </div>
    );
}
