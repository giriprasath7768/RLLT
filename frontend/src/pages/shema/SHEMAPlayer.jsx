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
            className="flex flex-col items-center justify-start min-w-0 border-[2px] bg-white shadow-sm pt-2 pb-2 cursor-pointer hover:bg-gray-100 transition-colors"
            style={{ flex: 1.0, borderColor: hexColor }}
        >
            <span className={`font-serif font-black text-xl leading-none drop-shadow-sm pb-2 ${letterColor}`}>
                {letter}
            </span>
            <span className="font-black text-sm pt-2 pb-2 leading-none text-black">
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
            className="flex flex-col items-center min-w-0 bg-gray-500 border-[1px] border-black cursor-pointer hover:-translate-y-1 transition-transform relative h-full drop-shadow-md pb-0"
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
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 text-[13px] sm:text-[14px] font-black uppercase whitespace-nowrap"
                        style={{
                            color: textColor || '#ffffff',
                            textShadow: '-0.5px 0.5px 0px #a39b8c, -1px 1px 0px #8b8374, -2px 2px 0px #635b4c, -3px 3px 0px #4a4336, -4px 4px 4px rgba(0,0,0,0.8)',
                            letterSpacing: label.length > 8 ? '0px' : '2px'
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
                <span className="font-extrabold text-[15px] sm:text-[18px] text-black drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] z-10 relative">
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
    const [stageWidth, setStageWidth] = useState(870);
    const [backHeight, setBackHeight] = useState(560);

    const backZoom = Math.min(0.82, stageWidth / 1060);
    const tz = Math.ceil(stageWidth / 2);

    useEffect(() => {
        if (!popupRef.current) return;
        const updateStageWidth = () => {
            if (popupRef.current) {
                const w = popupRef.current.offsetWidth || 870;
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
                const rawH = backContentRef.current.offsetHeight || 680;
                const scaledH = Math.ceil(rawH * backZoom);
                if (scaledH > 350) setBackHeight(scaledH);
            }
        };
        updateBackHeight();
        const ro = new ResizeObserver(updateBackHeight);
        ro.observe(backContentRef.current);
        return () => ro.disconnect();
    }, [backZoom, assignedChartData]);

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
            className="relative mx-auto w-[96vw] max-w-[870px]"
            style={{
                height: `${isFlipped ? backHeight : 450}px`,
                perspective: '1800px',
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
                {/* FRONT FACE (450px Pencils + WISDOM centered cleanly on the 0deg cube face) */}
                <div
                    className="absolute inset-0 w-full h-full flex items-end justify-center pointer-events-none"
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
                        className="w-[90vw] max-w-[450px] h-[450px] bg-white flex flex-col pt-2 pb-4 px-1 rounded-t-lg overflow-hidden border border-gray-400 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
                        style={{ pointerEvents: isFlipped ? 'none' : 'auto' }}
                    >
                    {/* Pencils Row */}
                    <div className="flex px-1 gap-1 h-[210px] pb-2 w-full justify-between items-stretch">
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
                    <div className="w-full bg-black py-0 text-white flex justify-between items-center px-[12px] font-black text-[14px] sm:text-[16px] mx-0 drop-shadow-md z-10 shrink-0 mb-0">
                        {'TRANSFORMATION'.split('').map((char, i) => (
                            <span key={i}>{char}</span>
                        ))}
                    </div>

                    {/* Content Area (no scrollbar, matches SMT page player popup) */}
                    <div className="px-3 pt-2 pb-2 flex flex-col justify-between font-bold font-serif whitespace-nowrap bg-white overflow-hidden w-full h-[180px] shrink gap-0 relative">
                        {/* Three-line Menu Icon aligned directly beneath 'O' in TRANSFORMATION */}
                        <div className="absolute top-2 right-[39px] z-30">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                                    className="flex items-center justify-center w-5 h-5 cursor-pointer focus:outline-none bg-transparent border-0 p-0"
                                    title="Menu"
                                >
                                    <i className={`pi ${isMenuOpen ? 'pi-times' : 'pi-bars'} text-black hover:text-gray-700 transition-colors`} style={{ fontSize: '15px' }}></i>
                                </button>
                                {isMenuOpen && (
                                    <div className="absolute right-0 top-6 bg-white border border-gray-200 shadow-xl rounded-md w-48 py-1 z-40 overflow-hidden transform origin-top-right transition-all">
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
                        <div className="absolute top-2 right-[8px] z-30">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsMenuOpen(false);
                                    onFlipChange(true);
                                }}
                                className="flex items-center justify-center w-5 h-5 cursor-pointer focus:outline-none bg-transparent border-0 p-0"
                                title="View Assigned Reading Plan Chart"
                            >
                                <i className="pi pi-info-circle text-black hover:text-blue-600 transition-colors" style={{ fontSize: '16px' }}></i>
                            </button>
                        </div>

                        {!isSliderMode ? (
                            wisdomItems.map((item, idx) => (
                                <div
                                    key={item.key}
                                    className="flex items-center gap-1 border-2 rounded py-0 px-1 transition-all mr-[68px]"
                                    style={{ borderColor: activeSquare === item.key ? item.color : 'transparent' }}
                                >
                                    <span className="text-black text-[13px] sm:text-[15px] font-black flex-shrink-0 leading-none">{idx + 1}.</span>
                                    <span
                                        onClick={() => { setActiveSquare(item.key); onLetterClick(item.color); }}
                                        style={{ color: item.color }}
                                        className="text-[17px] sm:text-[19px] font-black leading-none drop-shadow-sm cursor-pointer flex-shrink-0 px-1"
                                    >
                                        {item.letter}
                                    </span>
                                    <input
                                        type="text"
                                        value={texts[item.key]}
                                        onChange={(e) => setTexts({ ...texts, [item.key]: e.target.value })}
                                        className="text-black text-[11px] sm:text-[13px] font-black uppercase tracking-normal bg-transparent outline-none flex-grow min-w-0 leading-none border-0"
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

                {/* BACK FACE (Full-size Assigned Chart Student View on the +90deg cube face — zero reflow during flip) */}
                <div
                    className="absolute inset-0 w-full h-full flex items-end justify-center"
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
                    <div ref={backContentRef} className="w-[1060px] shrink-0" style={{ zoom: backZoom }}>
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
        (selectedDayNum ? `NO AUDIO (DAY ${selectedDayNum})` : 'AUDIO');

    return (
        <div className="min-h-screen flex flex-col bg-white overflow-x-hidden">
            {/* Top Bar Menu Only (No Sidebar Menu) */}
            <AdminHeader hideMenuButton={true} />

            {/* Centered SMT Audio Player Alone (moves down cleanly when Settings pencil panel is open) */}
            <main className="flex-1 flex flex-col items-center justify-center px-3 py-4 relative transition-all duration-300">
                <div className="w-full flex flex-col items-center gap-3">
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

                    {/* SMT Style Audio Player */}
                    <div
                        className="w-[90%] max-w-[450px] h-[50px] border-[5px] shadow-[0_10px_30px_rgba(0,0,0,0.35)] flex items-center px-3.5 transition-all duration-300 rounded-[8px]"
                        style={{ backgroundColor: playerBgColor, borderColor: playerBorderColor }}
                    >
                        {/* Left Side: Play / Pause Button */}
                        <button
                            type="button"
                            onClick={togglePlay}
                            className="outline-none mr-2.5 flex items-center shrink-0 bg-transparent border-0 p-0 cursor-pointer"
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
                        <div className="flex-1 flex flex-col justify-center gap-0.5 mx-2 relative top-0 min-w-0">
                            <div
                                className="w-[98%] mx-auto h-[3px] bg-[#e4baaf]/70 cursor-pointer rounded-full relative hover:h-[4px] transition-all"
                                onClick={handleSeek}
                            >
                                <div
                                    className="absolute top-0 left-0 h-full bg-[#fe8b80] rounded-full drop-shadow-sm transition-all pointer-events-none"
                                    style={{ width: `${audioDuration ? (audioProgress / audioDuration) * 100 : 0}%` }}
                                />
                            </div>

                            <div className="flex justify-between items-center w-full text-black font-bold text-[12px] tracking-wide mt-0.5 select-none pointer-events-none leading-none">
                                <span className="font-black">{formatTrackTime(audioProgress)}</span>
                                <span className="text-[12px] uppercase tracking-widest leading-none drop-shadow-sm truncate px-2 flex-1 text-center font-black">
                                    {activeTrackTitle}
                                </span>
                                <span className="font-black">{formatTrackTime(audioDuration)}</span>
                            </div>
                        </div>

                        {/* Right Side: Settings & Reset/Stop */}
                        <div className="flex items-center gap-0.5 ml-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowWisdomOverlay(prev => !prev)}
                                className="hover:rotate-90 transition-all duration-300 outline-none w-7 h-7 flex items-center justify-center relative bg-transparent border-0 p-0 cursor-pointer"
                                style={{ color: '#000000' }}
                                title="Player Settings"
                            >
                                <i className="pi pi-cog text-[18px]" style={{ color: '#000000' }}></i>
                            </button>
                            <button
                                type="button"
                                onClick={handleResetStop}
                                className="text-black outline-none w-7 h-7 flex items-center justify-center ml-0.5 bg-transparent border-0 p-0 cursor-pointer"
                                title="Stop / Reset"
                            >
                                <i className="pi pi-times-circle text-[18px]" style={{ color: '#000000' }}></i>
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
