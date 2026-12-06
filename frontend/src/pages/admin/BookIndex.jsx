import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import HTMLFlipBook from 'react-pageflip';
import { splitS3Data, splitS4Data } from '../../utils/chartDataSplitter';
import { StudentService } from '../../services/studentService';
import ScrollMenuModal from '../../components/admin/ScrollMenuModal';

const explodeBookString = (str, booksDB) => {
    if (!str) return [];

    const parts = str.split(',').map(s => s.trim());
    const exploded = [];

    const toTitleCase = (str) => {
        const spaced = str.replace(/^(\d+)([a-zA-Z]+)/, '$1 $2');
        return spaced.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    };

    const getFullName = (abbr) => {
        let lookup = abbr.trim().toUpperCase();
        if (lookup === 'PRO') lookup = 'PROVERBS';
        const compactLookup = lookup.replace(/[.\s]+/g, '');
        const compactRaw = abbr.trim().toUpperCase().replace(/[.\s]+/g, '');

        if (!booksDB || !booksDB.length) return toTitleCase(lookup);
        const book = booksDB.find(b => {
            const sf = (b.short_form || '').trim().toUpperCase();
            const nm = (b.name || '').trim().toUpperCase();
            return (
                sf === lookup ||
                nm === lookup ||
                sf === abbr.trim().toUpperCase() ||
                nm === abbr.trim().toUpperCase() ||
                (sf && (sf.replace(/[.\s]+/g, '') === compactLookup || sf.replace(/[.\s]+/g, '') === compactRaw)) ||
                (nm && (nm.replace(/[.\s]+/g, '') === compactLookup || nm.replace(/[.\s]+/g, '') === compactRaw))
            );
        });
        return book ? toTitleCase(book.name.trim()) : toTitleCase(lookup);
    };

    parts.forEach(part => {
        const rangeMatch = part.match(/^(.+?)\s+(\d+)\s*-\s*(\d+)$/);
        const singleMatch = part.match(/^(.+?)\s+(\d+)$/);

        if (rangeMatch) {
            const bookName = getFullName(rangeMatch[1].trim());
            const from = parseInt(rangeMatch[2]);
            const to = parseInt(rangeMatch[3]);
            for (let i = from; i <= to; i++) {
                exploded.push(`${bookName} ${i}`);
            }
        } else if (singleMatch) {
            const bookName = getFullName(singleMatch[1].trim());
            exploded.push(`${bookName} ${singleMatch[2]}`);
        } else {
            exploded.push(getFullName(part));
        }
    });

    return exploded;
};

const GlobalPDFPageOverrides = () => (
    <style>{`
        .bookindex-reader-bg {
            background-color: #e8d5a2;
            background-image: 
                linear-gradient(rgba(139, 69, 19, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(139, 69, 19, 0.03) 1px, transparent 1px);
            background-size: 20px 20px, 20px 20px;
            box-shadow: inset 0 0 45px rgba(101, 42, 14, 0.4), 0 25px 50px rgba(0,0,0,0.7);
            border-radius: 4px;
        }
        .smt-canvas-wrapper {
            position: absolute !important;
            inset: 0 !important;
            width: 100% !important;
            height: 100% !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            z-index: 0;
            overflow: visible !important;
            transform: scale(0.96) !important;
        }
        .smt-canvas-wrapper canvas {
            width: 100% !important;
            height: 100% !important;
            object-fit: contain !important;
        }
        .pdf-page-content {
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            user-select: text !important;
            cursor: text !important;
            z-index: 50 !important;
            line-height: 1 !important;
        }
        .react-pdf__Page__textContent span {
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            user-select: text !important;
        }
        .pdf-selectable-paragraph {
            display: inline;
            position: relative;
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            user-select: text !important;
        }
        @media (max-width: 768px) {
            .bookindex-reader-bg,
            .bookindex-reader-bg *,
            .pdf-page-content,
            .pdf-page-content *,
            .pdf-selectable-paragraph,
            .pdf-selectable-paragraph * {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
            }
        }
        .tier1-scroll::-webkit-scrollbar {
            width: 6px;
        }
        .tier1-scroll::-webkit-scrollbar-track {
            background: #1f2937;
        }
        .tier1-scroll::-webkit-scrollbar-thumb {
            background: #4b5563;
            border-radius: 4px;
        }
        .tier2-scroll::-webkit-scrollbar {
            height: 6px;
        }
        .tier2-scroll::-webkit-scrollbar-track {
            background: transparent;
        }
        .tier2-scroll::-webkit-scrollbar-thumb {
            background: #9ca3af;
            border-radius: 4px;
        }
    `}</style>
);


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
            <span className={`font-black text-sm pt-2 pb-2 leading-none text-black`}>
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
            {/* Wooden Tip (Top 20%) */}
            <div className={`w-full h-[20%] relative flex justify-center items-end ${tipColorClass}`}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-[97%] h-full">
                    <polygon points="50,0 0,100 100,100" fill="#f4d1a6" />
                    <polygon points="50,0 25,50 75,50" fill="currentColor" />
                </svg>
            </div>

            {/* Hexagonal Color Body (Middle 60%) */}
            <div className={`w-[97%] h-[60%] flex relative ${bodyColorClass} overflow-hidden border-t-2 border-black/10`}>
                {/* Left face shadow */}
                <div className="w-[25%] h-full bg-black/20 border-r border-black/10"></div>

                {/* Center face Label */}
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

                {/* Right face deep shadow */}
                <div className="w-[25%] h-full bg-black/40 border-l border-white/10"></div>
            </div>

            {/* Metal Ferrule Base (Bottom 8%) */}
            <div className="w-[100%] h-[8%] bg-gradient-to-r from-gray-500 via-gray-200 to-gray-600 flex flex-col justify-between py-[1px] sm:py-[2px] relative shadow-lg z-10 border-t-2 border-black/20 overflow-hidden">
                <div className="w-full h-[1px] bg-black/20 shadow-sm"></div>
                <div className="w-full h-[1px] bg-white/50"></div>
                <div className="w-full h-[1px] bg-black/20 shadow-sm"></div>
                <div className="w-full h-[1px] bg-white/50"></div>
            </div>

            {/* Colored Base Cap & Number (Bottom 12%) */}
            <div className={`w-[97%] h-[12%] flex items-center justify-center relative rounded-b-md shadow-md z-10 overflow-hidden ${bodyColorClass} border-t border-black/50`}>
                {/* Cylindrical shading to match 3D volume but not sharp hexagonal */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/30"></div>
                <span className="font-extrabold text-[15px] sm:text-[18px] text-black drop-shadow-sm z-10 relative">
                    {baseNum}
                </span>
            </div>
        </div>
    );
};

const WisdomOverlay = ({ onPencilClick, onLetterClick }) => {
    const [texts, setTexts] = React.useState({
        W: "ISDOM OF GOD",
        I: "MAGINATION",
        S: "CRIPTURES TO PRAYER",
        D: "AILY GROWING IN GODLINESS",
        O: "BEDIENCE TO GOD'S WILL",
        M: "EDITATING ON GOD'S CHARACTER"
    });
    const [activeSquare, setActiveSquare] = React.useState(null);
    const [pencilTextColor, setPencilTextColor] = React.useState('#ffffff');
    const [isMenuOpen, setIsMenuOpen] = React.useState(false);
    const [isSliderMode, setIsSliderMode] = React.useState(false);
    const [currentSlideIndex, setCurrentSlideIndex] = React.useState(0);

    React.useEffect(() => {
        if (isSliderMode && activeSquare) {
            const idx = wisdomItems.findIndex(i => i.key === activeSquare);
            if (idx !== -1 && idx !== currentSlideIndex) {
                setCurrentSlideIndex(idx);
            }
        }
    }, [activeSquare, isSliderMode]);

    React.useEffect(() => {
        let interval;
        if (isSliderMode && !activeSquare) {
            interval = setInterval(() => {
                setCurrentSlideIndex((prev) => (prev < wisdomItems.length - 1 ? prev + 1 : 0));
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isSliderMode, activeSquare, currentSlideIndex]);

    const wisdomItems = [
        { letter: 'W', color: '#8e2b8c', key: 'W' },
        { letter: 'I', color: '#294291', key: 'I' },
        { letter: 'S', color: '#86c5f7', key: 'S' },
        { letter: 'D', color: '#38b948', key: 'D' },
        { letter: 'O', color: '#e3242b', key: 'O' },
        { letter: 'M', color: '#ed9b26', key: 'M' }
    ];

    return (
        <div className="bg-white flex-grow flex flex-col pt-2 pb-4 px-1 rounded-t-lg overflow-hidden border border-gray-400 w-full h-[450px]">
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
                {"TRANSFORMATION".split('').map((char, i) => (
                    <span key={i}>{char}</span>
                ))}
            </div>

            {/* Content Area */}
            <div className="px-3 pt-2 pb-2 flex flex-col justify-between font-bold font-serif whitespace-nowrap bg-white overflow-hidden w-full h-[180px] shrink gap-0 relative">

                {/* List Header Options / Menu */}
                <div className="absolute top-1 right-2 z-30">
                    <div className="relative">
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="flex items-center justify-center w-5 h-5 cursor-pointer focus:outline-none"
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
                                    onClick={() => {
                                        setIsSliderMode(!isSliderMode);
                                        setIsMenuOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2 text-[11px] font-bold text-gray-700 hover:bg-gray-100 flex items-center gap-2 transition-colors border-t border-gray-100"
                                >
                                    <i className={isSliderMode ? "pi pi-list" : "pi pi-images"} style={{ fontSize: '12px' }}></i>
                                    <span>{isSliderMode ? "Change to List Mode" : "Change to Slider Mode"}</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                {!isSliderMode ? (
                    wisdomItems.map((item, idx) => (
                        <div
                            key={item.key}
                            className={`flex items-center gap-1 border-2 rounded py-0 px-1 transition-all mr-8`}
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
                                className="text-black text-[11px] sm:text-[13px] font-black uppercase tracking-normal bg-transparent outline-none flex-grow min-w-0 leading-none"
                            />
                        </div>
                    ))
                ) : (
                    <div className="flex-grow flex items-center justify-center relative w-full h-full border-2 border-gray-100 rounded-lg overflow-hidden bg-white shadow-inner">
                        {/* Slide Container */}
                        <div className="w-full h-full relative" style={{ perspective: '1000px' }}>
                            {wisdomItems.map((item, idx) => (
                                <div
                                    key={item.key}
                                    className={`absolute inset-0 flex flex-col justify-center items-center transition-all duration-500 ease-in-out px-6`}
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
                                                className={`text-black font-black uppercase bg-transparent outline-none leading-tight text-left transition-all ${['M', 'D'].includes(item.key) ? 'text-[12px] sm:text-[14px] tracking-normal' : 'text-[14px] sm:text-[16px] tracking-widest'}`}
                                                style={{ width: `calc(${texts[item.key].length * 1.4}ch + 3rem)`, minWidth: '50px', maxWidth: '90%' }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Dots Indicator */}
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                            {wisdomItems.map((_, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setCurrentSlideIndex(idx)}
                                    className={`w-2 h-2 rounded-full transition-all duration-300 focus:outline-none ${idx === currentSlideIndex ? 'bg-gray-800 scale-125' : 'bg-gray-300 hover:bg-gray-400'}`}
                                ></button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const DraggableWrapper = ({ children, initialX = 0, initialY = 0, className = "" }) => {
    const [position, setPosition] = useState({ x: initialX, y: initialY });
    const [isDragging, setIsDragging] = useState(false);
    const dragRef = useRef(null);
    const offset = useRef({ x: 0, y: 0 });
    const [direction, setDirection] = useState('top');

    const handleMouseDown = (e) => {
        if (e.target.closest('button, input, [data-nodrag="true"]')) return;
        setIsDragging(true);
        offset.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y
        };
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - offset.current.x,
            y: e.clientY - offset.current.y
        });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    useEffect(() => {
        if (dragRef.current) {
            const rect = dragRef.current.getBoundingClientRect();
            const viewportHeight = window.innerHeight;
            if (rect.top < viewportHeight * 0.35) {
                setDirection('down');
            } else {
                setDirection('top');
            }
        }
    }, [position]);

    return (
        <div
            ref={dragRef}
            onMouseDown={handleMouseDown}
            style={{
                transform: `translateX(-50%) translate(${position.x}px, ${position.y}px)`,
                cursor: isDragging ? 'grabbing' : 'grab'
            }}
            className={className}
        >
            {typeof children === 'function' ? children({ direction }) : children}
        </div>
    );
};

// Extracted globally resilient Canvas styling enforcing absolute compliance to wrapper edges.
const GlobalPDFPageOverridesSMT = () => (
    <style>{`
        .smt-canvas-wrapper {
            position: absolute !important;
            inset: 0 !important;
            width: 100% !important;
            height: 100% !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            z-index: 0;
            overflow: visible !important;
            transform: scale(0.96) !important;
        }
        .smt-canvas-wrapper canvas {
            width: 100% !important;
            height: 100% !important;
            object-fit: contain !important;
        }
        .react-pdf__Page__textContent {
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            user-select: text !important;
            cursor: text !important;
            z-index: 50 !important;
            line-height: 1 !important;
        }
        .react-pdf__Page__textContent span {
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            user-select: text !important;
        }
        .pdf-selectable-paragraph {
            display: inline;
            position: relative;
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            user-select: text !important;
        }
        @media (max-width: 768px) {
            .bookindex-reader-bg,
            .bookindex-reader-bg *,
            .pdf-page-content,
            .pdf-page-content *,
            .pdf-selectable-paragraph,
            .pdf-selectable-paragraph * {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
            }
        }

        @keyframes unrollScroll {
            0% { max-height: 0; opacity: 0; transform: scaleY(0); }
            100% { max-height: 600px; opacity: 1; transform: scaleY(1); }
        }
        @keyframes bookIndexScrollAppear {
            0% { opacity: 0; transform: translateY(-14px) scale(0.96); }
            100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes bookIndexScrollUnroll {
            0% { height: 0px; }
            100% { height: calc(var(--scroll-w) * 0.785); }
        }
        @keyframes bookIndexScrollFloat {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-6px); }
        }
        @keyframes bookIndexPrintText {
            0% {
                opacity: 0;
                clip-path: inset(0 100% 0 0);
            }
            8% {
                opacity: 1;
            }
            100% {
                opacity: 1;
                clip-path: inset(0 0% 0 0);
            }
        }
        @keyframes bookIndexPrintDivider {
            0% {
                opacity: 0;
                transform: scaleX(0);
            }
            100% {
                opacity: 1;
                transform: scaleX(1);
            }
        }
        .bookindex-scroll-stage {
            --scroll-w: min(92vw, 540px, calc((100vh - 115px) / 1.09));
            width: var(--scroll-w);
            animation:
                bookIndexScrollAppear 0.45s ease-out both,
                bookIndexScrollFloat 5.5s ease-in-out 4.2s infinite;
            filter: drop-shadow(0 18px 28px rgba(45, 22, 6, 0.35));
        }
        .bookindex-scroll-paper-unroll {
            height: 0px;
            overflow: hidden;
            animation: bookIndexScrollUnroll 3.7s cubic-bezier(0.22, 1, 0.36, 1) 0.35s forwards;
            will-change: height;
        }
        .bookindex-print-line {
            opacity: 0;
            clip-path: inset(0 100% 0 0);
            animation-name: bookIndexPrintText;
            animation-timing-function: linear;
            animation-fill-mode: forwards;
            will-change: clip-path, opacity;
        }
        .bookindex-print-divider {
            opacity: 0;
            transform: scaleX(0);
            transform-origin: center;
            animation: bookIndexPrintDivider 0.45s ease-out 5.45s forwards;
        }
        .bookindex-scroll-cinzel {
            font-family: 'Cinzel', Georgia, serif;
        }
        .bookindex-scroll-times {
            font-family: 'Times New Roman', Georgia, serif;
        }
        .ancient-scroll-bg {
            background-color: #e8d5a2;
            background-image: 
                linear-gradient(rgba(139, 69, 19, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(139, 69, 19, 0.03) 1px, transparent 1px),
                url('data:image/svg+xml;utf8,<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><filter id="noise"><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(%23noise)" opacity="0.12"/></svg>');
            background-size: 20px 20px, 20px 20px, 100% 100%;
            border-left: 10px solid transparent;
            border-right: 10px solid transparent;
            box-shadow: inset 0 0 45px rgba(101, 42, 14, 0.4), 0 25px 50px rgba(0,0,0,0.7);
            border-radius: 4px;
            animation: unrollScroll 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.2) forwards;
        }
    `}</style>
);

// Constants for PDF Highlighting Tool
const HIGHLIGHT_CATEGORIES = [
    { label: "Wisdom of God", color: "#DC2626" }, // Red-600
    { label: "Imagination", color: "#D97706" }, // Amber-600
    { label: "Scriptures to prayer", color: "#2563EB" }, // Blue-600
    { label: "Daily growing in Godliness", color: "#16A34A" }, // Green-600
    { label: "Obedience to God in action", color: "#EA580C" }, // Orange-600
    { label: "Meditating on God's Character", color: "#9333EA" }, // Purple-600
    { label: "TRANSFORMATION", color: "#DB2777" } // Pink-600
];

const SEVEN_MOUNTAIN_SPHERES = [
    { label: "Family", color: "#86c5f7" },
    { label: "Finance", color: "#38b948" },
    { label: "Government", color: "#60A5FA" },
    { label: "Talent", color: "#8b2671" },
    { label: "Training", color: "#f17a41" },
    { label: "Spirituality", color: "#ebe244" },
    { label: "Service", color: "#e3242b" }
];




const HighlightOverlay = ({ h }) => {
    const format = (h.format || 'highlight').toLowerCase();
    const opt = h.styleOption || 'hl-5';
    const color = h.color;

    const renderHighlight = () => {
        if (format === 'square' || format === 'circle' || format === 'oval') {
            let minTop = 100, minLeft = 100, maxBottom = 0, maxRight = 0;
            h.rects.forEach(r => {
                if (r.top < minTop) minTop = r.top;
                if (r.left < minLeft) minLeft = r.left;
                if (r.top + r.height > maxBottom) maxBottom = r.top + r.height;
                if (r.left + r.width > maxRight) maxRight = r.left + r.width;
            });

            const isOval = format === 'circle' || format === 'oval';

            // Expand by exactly 5px vertically, and 3.8px horizontally (or 8px for oval to accommodate curve)
            const paddingY = 5;
            const paddingX = isOval ? 8 : 3.8;

            let style = {
                position: 'absolute',
                top: `calc(${minTop}% - ${paddingY}px)`,
                left: `calc(${minLeft}% - ${paddingX}px)`,
                width: `calc(${maxRight - minLeft}% + ${paddingX * 2}px)`,
                height: `calc(${maxBottom - minTop}% + ${paddingY * 2}px)`,
                zIndex: 45,
                pointerEvents: 'none',
                boxSizing: 'border-box'
            };

            if (isOval) {
                style.borderRadius = '9999px';
            } else {
                style.borderRadius = '3px';
            }

            if (opt === 'inner-shadow') {
                style.boxShadow = `inset 0 0 6px ${color}`;
            } else if (opt === 'outer-shadow') {
                style.boxShadow = `0 0 8px ${color}`;
            } else {
                const parts = opt.split('-');
                const bStyle = parts[0] || 'solid';
                const bWidth = parts[0] === 'solid' && parts[1] === '1px' ? '1.5px' : '3.5px';
                style.border = `${bWidth} ${bStyle} ${color}`;
            }

            return <div style={style} />;
        }

        // For highlight and underline
        return (
            <React.Fragment>
                {h.rects.map((rect, i) => {
                    const expandTop = 0.7;
                    const expandBottom = 0.3;
                    const expandX = 0.1;

                    let style = {
                        position: 'absolute',
                        top: `${Math.max(0, rect.top - expandTop)}%`,
                        left: `${Math.max(0, rect.left - expandX)}%`,
                        width: `${rect.width + (expandX * 2)}%`,
                        height: `${rect.height + expandTop + expandBottom}%`,
                        zIndex: 45,
                        pointerEvents: 'none'
                    };

                    if (format === 'underline') {
                        const px = opt.split('-')[1] || '2px';
                        style.borderBottom = `${px} solid ${color}`;
                    } else {
                        const hlLvl = parseInt(opt.split('-')[1] || '5');
                        style.backgroundColor = color;
                        style.opacity = 0.75;
                        style.mixBlendMode = 'multiply';

                        const pct = (hlLvl / 5) * 70;
                        const baseHeight = rect.height + expandTop + expandBottom;
                        style.height = `${(baseHeight * pct) / 100}%`;
                        style.top = `${Math.max(0, rect.top - expandTop) + (baseHeight * (100 - pct) / 200)}%`;
                    }

                    return <div key={`${h.id}_${i}`} style={style} />;
                })}
            </React.Fragment>
        );
    };

    return renderHighlight();
};

const PDFPageRender = React.forwardRef((props, ref) => {
    const { isMobile = false } = props;
    const isRightPage = props.pageNumber % 2 !== 0;

    const rightSpineObj = { background: 'linear-gradient(to right, rgba(0,0,0,0.4) 0%, rgba(255,255,255,0.2) 3%, rgba(0,0,0,0.05) 8%, rgba(0,0,0,0) 25%)' };
    const leftSpineObj = { background: 'linear-gradient(to left, rgba(0,0,0,0.4) 0%, rgba(255,255,255,0.2) 3%, rgba(0,0,0,0.05) 8%, rgba(0,0,0,0) 25%)' };
    const rightEdgeObj = { background: 'linear-gradient(to left, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0) 5%)' };
    const leftEdgeObj = { background: 'linear-gradient(to right, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0) 5%)' };
    const lightingObj = { background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.4) 0%, rgba(0,0,0,0.06) 100%)' };

    const paragraphs = props.pageData?.paragraphs || [];
    const imageUrl = props.pageData?.image_url || null;
    const totalChars = paragraphs.reduce((sum, p) => sum + (p ? p.length : 0), 0);
    const paraCount = paragraphs.length;

    const pageContentRef = React.useRef(null);
    const innerWrapRef = React.useRef(null);
    const metricsCacheRef = React.useRef(null);

    const baseW = props.width || 600;
    const defaultFontSize = Math.max(13, baseW * 0.0228);
    const defaultHeadingSize = defaultFontSize * 1.24;
    const defaultLineHeight = 1.56;
    const defaultGap = Math.max(7, baseW * 0.0155);

    const cacheKey = `${baseW}_${props.pageNumber}_${paraCount}_${totalChars}`;
    const activeMetrics = (metricsCacheRef.current && metricsCacheRef.current.key === cacheKey)
        ? metricsCacheRef.current
        : {
            key: cacheKey,
            fontSize: defaultFontSize,
            headingSize: defaultHeadingSize,
            lineHeight: defaultLineHeight,
            gap: defaultGap
        };

    React.useLayoutEffect(() => {
        const pageEl = pageContentRef.current;
        const innerEl = innerWrapRef.current;
        if (!pageEl || !innerEl || paraCount === 0) return;

        const calibratePageTypography = () => {
            const cs = window.getComputedStyle(pageEl);
            const padTop = parseFloat(cs.paddingTop) || 0;
            const padBottom = parseFloat(cs.paddingBottom) || 0;
            const availH = pageEl.clientHeight - padTop - padBottom;
            if (availH <= 80) return;

            const actualW = pageEl.clientWidth || baseW;
            const baseFs = Math.max(13, actualW * 0.0228);
            const baseHs = baseFs * 1.24;
            const baseLh = 1.56;
            const baseGp = Math.max(7, actualW * 0.0155);

            const isFullPage = paraCount >= 11 || totalChars >= 1250;

            innerEl.style.setProperty('--pdf-font-size', `${baseFs}px`);
            innerEl.style.setProperty('--pdf-heading-size', `${baseHs}px`);
            innerEl.style.setProperty('--pdf-line-height', `${baseLh}`);
            innerEl.style.setProperty('--pdf-gap', `${baseGp}px`);

            const naturalH = innerEl.scrollHeight;

            if (isFullPage || naturalH > availH * 0.975) {
                let low = 0.65;
                let high = isFullPage ? 1.35 : 1.02;
                let bestScale = low;

                for (let step = 0; step < 8; step++) {
                    const mid = (low + high) / 2;
                    const fs = baseFs * mid;
                    const hs = fs * 1.24;
                    const lh = Math.max(1.35, Math.min(1.68, baseLh * (0.45 + 0.55 * mid)));
                    const gp = baseGp * mid;

                    innerEl.style.setProperty('--pdf-font-size', `${fs}px`);
                    innerEl.style.setProperty('--pdf-heading-size', `${hs}px`);
                    innerEl.style.setProperty('--pdf-line-height', `${lh}`);
                    innerEl.style.setProperty('--pdf-gap', `${gp}px`);

                    if (innerEl.scrollHeight <= availH * 0.97) {
                        bestScale = mid;
                        low = mid;
                    } else {
                        high = mid;
                    }
                }

                const finalFs = baseFs * bestScale;
                const finalHs = finalFs * 1.24;
                const finalLh = Math.max(1.35, Math.min(1.68, baseLh * (0.45 + 0.55 * bestScale)));
                let finalGp = baseGp * bestScale;

                innerEl.style.setProperty('--pdf-font-size', `${finalFs}px`);
                innerEl.style.setProperty('--pdf-heading-size', `${finalHs}px`);
                innerEl.style.setProperty('--pdf-line-height', `${finalLh}`);
                innerEl.style.setProperty('--pdf-gap', `${finalGp}px`);

                // Distribute any remaining vertical space on full pages so content spans cleanly from top to bottom
                const usedH = innerEl.scrollHeight;
                if (isFullPage && paraCount > 1 && usedH < availH * 0.965) {
                    const extraGap = (availH * 0.968 - usedH) / (paraCount - 1);
                    finalGp = Math.min(finalGp + extraGap, finalFs * 1.45);
                    innerEl.style.setProperty('--pdf-gap', `${finalGp}px`);
                }

                metricsCacheRef.current = {
                    key: cacheKey,
                    fontSize: finalFs,
                    headingSize: finalHs,
                    lineHeight: finalLh,
                    gap: finalGp
                };
            } else {
                metricsCacheRef.current = {
                    key: cacheKey,
                    fontSize: baseFs,
                    headingSize: baseHs,
                    lineHeight: baseLh,
                    gap: baseGp
                };
            }
        };

        calibratePageTypography();

        let ro = null;
        if (typeof ResizeObserver !== 'undefined') {
            ro = new ResizeObserver(() => {
                calibratePageTypography();
            });
            ro.observe(pageEl);
        }

        return () => {
            if (ro) ro.disconnect();
        };
    }, [baseW, props.pageNumber, paraCount, totalChars, cacheKey]);

    return (
        <div className={`page bg-[#ffffff] shadow-2xl w-full h-full`} ref={ref} data-density="soft">
            <div className={`page-content w-full bg-transparent flex flex-col relative overflow-hidden h-full justify-center items-center`}>
                <div
                    ref={pageContentRef}
                    className={`absolute inset-0 pdf-page-content px-[5.8%] pt-[4.5%] pb-[4.2%] flex flex-col z-50 text-left pointer-events-none overflow-hidden`}
                    data-page-number={props.pageNumber}
                >
                    {paragraphs.length > 0 ? (
                        <div
                            ref={innerWrapRef}
                            className="flex flex-col w-full"
                            style={{
                                '--pdf-font-size': `${activeMetrics.fontSize}px`,
                                '--pdf-heading-size': `${activeMetrics.headingSize}px`,
                                '--pdf-line-height': `${activeMetrics.lineHeight}`,
                                '--pdf-gap': `${activeMetrics.gap}px`,
                                gap: 'var(--pdf-gap)'
                            }}
                        >
                            {paragraphs.map((para, i) => {
                                const trimmed = (para || '').trim();
                                const numberedMatch = trimmed.match(/^(\d{1,3}\.)\s+(.*)$/);
                                const isHeading = !numberedMatch && trimmed.length > 0 && trimmed.length <= 68 && !/[.!?”’"']$/.test(trimmed);

                                if (numberedMatch) {
                                    return (
                                        <span
                                            key={i}
                                            className="pdf-selectable-paragraph font-serif text-[#1a1a1a] pointer-events-auto block"
                                            style={{
                                                fontSize: 'var(--pdf-font-size)',
                                                lineHeight: 'var(--pdf-line-height)',
                                                paddingLeft: '2.15em',
                                                textIndent: '-2.15em',
                                                textAlign: 'justify'
                                            }}
                                            id={`para-${props.pageNumber}-${i}`}
                                        >
                                            <strong style={{ display: 'inline-block', minWidth: '2.15em', textIndent: 0, textAlign: 'left', fontWeight: 700 }}>
                                                {numberedMatch[1]}{' '}
                                            </strong>
                                            {numberedMatch[2]}
                                        </span>
                                    );
                                }

                                return (
                                    <span
                                        key={i}
                                        className={`pdf-selectable-paragraph font-serif pointer-events-auto block ${isHeading ? 'font-bold text-[#0f172a] mt-0.5' : 'text-[#1a1a1a]'}`}
                                        style={{
                                            fontSize: isHeading ? 'var(--pdf-heading-size)' : 'var(--pdf-font-size)',
                                            lineHeight: isHeading ? 1.3 : 'var(--pdf-line-height)'
                                        }}
                                        id={`para-${props.pageNumber}-${i}`}
                                    >
                                        {para}
                                    </span>
                                );
                            })}
                        </div>
                    ) : imageUrl ? (
                        <img
                            src={`http://${window.location.hostname}:8000${imageUrl}`}
                            alt={`Page ${props.pageNumber}`}
                            className="w-full h-full object-contain pointer-events-none select-none"
                        />
                    ) : null}
                </div>

                {/* Render Highlight Overlays */}
                {props.pageHighlights && props.pageHighlights.map(h => (
                    <HighlightOverlay key={h.id} h={h} />
                ))}

                {!isMobile && <div className="absolute inset-y-0 inset-x-0 pointer-events-none z-10" style={lightingObj} />}
                {!isMobile && <div className="absolute inset-y-0 inset-x-0 pointer-events-none z-20" style={isRightPage ? rightSpineObj : leftSpineObj} />}
                {!isMobile && <div className="absolute inset-y-0 inset-x-0 pointer-events-none z-30" style={isRightPage ? rightEdgeObj : leftEdgeObj} />}

                {/* Explicit Corner Hover Zones - reduced size to prevent blocking text selection */}
                {!isMobile && (
                    <>
                        <div className="absolute top-0 left-0 w-[5%] h-[5%] cursor-pointer z-[60]" />
                        <div className="absolute top-0 right-0 w-[5%] h-[5%] cursor-pointer z-[60]" />
                        <div className="absolute bottom-0 left-0 w-[5%] h-[5%] cursor-pointer z-[60]" />
                        <div className="absolute bottom-0 right-0 w-[5%] h-[5%] cursor-pointer z-[60]" />
                    </>
                )}
                <div
                    className="absolute inset-0 z-[70]"
                    style={{ pointerEvents: props.isTextSelectionMode ? 'none' : 'auto' }}
                    onDoubleClick={props.onDoubleClick}
                />
            </div>
        </div>
    );
});

const BIBLICAL_ORDER = {
    "GENESIS": 1, "EXODUS": 2, "LEVITICUS": 3, "NUMBERS": 4, "DEUTERONOMY": 5,
    "JOSHUA": 6, "JUDGES": 7, "RUTH": 8, "1SAMUEL": 9, "2SAMUEL": 10,
    "1KINGS": 11, "2KINGS": 12, "1CHRONICLES": 13, "2CHRONICLES": 14, "EZRA": 15,
    "NEHEMIAH": 16, "ESTHER": 17, "JOB": 18, "PSALMS": 19, "PSALM": 19, "PROVERBS": 20, "PROVERB": 20,
    "ECCLESIASTES": 21, "SONGOFSOLOMON": 22, "SONGOFSONGS": 22, "SONG": 22, "ISAIAH": 23, "JEREMIAH": 24, "LAMENTATIONS": 25,
    "EZEKIEL": 26, "DANIEL": 27, "HOSEA": 28, "JOEL": 29, "AMOS": 30,
    "OBADIAH": 31, "JONAH": 32, "MICAH": 33, "NAHUM": 34, "HABAKKUK": 35,
    "ZEPHANIAH": 36, "HAGGAI": 37, "ZECHARIAH": 38, "MALACHI": 39,
    "MATTHEW": 40, "MARK": 41, "LUKE": 42, "JOHN": 43, "ACTS": 44,
    "ROMANS": 45, "1CORINTHIANS": 46, "2CORINTHIANS": 47, "GALATIANS": 48, "EPHESIANS": 49,
    "PHILIPPIANS": 50, "COLOSSIANS": 51, "1THESSALONIANS": 52, "2THESSALONIANS": 53, "1TIMOTHY": 54,
    "2TIMOTHY": 55, "TITUS": 56, "PHILEMON": 57, "HEBREWS": 58, "JAMES": 59,
    "1PETER": 60, "2PETER": 61, "1JOHN": 62, "2JOHN": 63, "3JOHN": 64,
    "JUDE": 65, "REVELATION": 66
};

const getBiblicalOrder = (bookName) => {
    if (!bookName) return 999;
    const clean = bookName.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return BIBLICAL_ORDER[clean] || 999;
};

const CurrentDateTimeDisplay = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const formatDateTimeHeader = (date) => {
        const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        
        const dayName = days[date.getDay()];
        const dayNum = date.getDate().toString().padStart(2, '0');
        const monthName = months[date.getMonth()];
        const year = date.getFullYear();
        
        let hours = date.getHours();
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;

        return `${dayName} ${dayNum} ${monthName} ${year} ${hours}:${minutes} ${ampm}`;
    };

    return (
        <div className="w-full bg-[#6c6c6c] text-[#f0f0f0] text-center py-2 text-[15px] tracking-[0.05em] font-['Arial'] border-y border-[#5a5a5a]">
            {formatDateTimeHeader(currentTime)}
        </div>
    );
};

const BookIndex = () => {
    const navigate = useNavigate();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [isTextSelectionMode, setIsTextSelectionMode] = useState(false);

    const [booksDB, setBooksDB] = useState([]);
    const [chaptersDB, setChaptersDB] = useState([]);
    const [contentDB, setContentDB] = useState([]);

    const [selectedBook, setSelectedBook] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [expandedBookId, setExpandedBookId] = useState(null);
    const [numPages, setNumPages] = useState(null);

    // FlipBook States
    const [currentPage, setCurrentPage] = useState(0);
    const [playerDimensions, setPlayerDimensions] = useState({ width: 400, height: 600 });
    const [aspectRatio, setAspectRatio] = useState(1.4142);
    const [aspectReady, setAspectReady] = useState(false);

    const flipBookRef = useRef(null);
    const bookContainerRef = useRef(null);

    // Group books by type

    // Highlighting State Memory
    const [highlights, setHighlights] = useState([]);
    const [selectionMenu, setSelectionMenu] = useState(null);
    const [showToolMenu, setShowToolMenu] = useState(false);

    // Audio Player State
    const audioRef = useRef(new Audio());
    const pageFlipAudioRef = useRef(new Audio('/page-flip.mp3.mp3'));
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioDuration, setAudioDuration] = useState(0);
    const [audioProgress, setAudioProgress] = useState(0);
    const [showAudioPlayer, setShowAudioPlayer] = useState(false);
    const [audioLoadedTrackName, setAudioLoadedTrackName] = useState(null);
    const [showWisdomOverlay, setShowWisdomOverlay] = useState(false);
    const [playerBgColor, setPlayerBgColor] = useState('#6195df');
    const [playerBorderColor, setPlayerBorderColor] = useState('#080b12');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const ad = audioRef.current;
        const updateTime = () => setAudioProgress(ad.currentTime);
        const updateDuration = () => setAudioDuration(ad.duration);
        const onEnd = () => setIsPlaying(false);

        ad.addEventListener('timeupdate', updateTime);
        ad.addEventListener('loadedmetadata', updateDuration);
        ad.addEventListener('ended', onEnd);
        return () => {
            ad.removeEventListener('timeupdate', updateTime);
            ad.removeEventListener('loadedmetadata', updateDuration);
            ad.removeEventListener('ended', onEnd);
            ad.pause();
        };
    }, []);


    const togglePlay = () => {
        if (!selectedBook || !selectedChapter) return;
        const trackIdentifier = `${selectedBook.name} ${selectedChapter.chapter_number}`;

        if (audioLoadedTrackName !== trackIdentifier) {
            const content = contentDB.find(c => c.book_id === selectedBook.id && c.chapter_id === selectedChapter.id);
            const mediaUrlStr = content?.audio_url || content?.video_url;

            if (mediaUrlStr) {
                let parsedAudioUrl = '';

                let rawAudios = [];
                if (Array.isArray(mediaUrlStr)) {
                    rawAudios = mediaUrlStr;
                } else if (typeof mediaUrlStr === 'string') {
                    try {
                        const parsed = JSON.parse(mediaUrlStr);
                        if (Array.isArray(parsed)) rawAudios = parsed;
                        else rawAudios = [parsed];
                    } catch (e) {
                        parsedAudioUrl = mediaUrlStr;
                    }
                }

                if (!parsedAudioUrl && rawAudios.length > 0) {
                    const firstAudio = rawAudios[0];
                    if (typeof firstAudio === 'string') {
                        parsedAudioUrl = firstAudio;
                    } else if (typeof firstAudio === 'object' && firstAudio !== null) {
                        parsedAudioUrl = firstAudio.url || firstAudio.path || '';
                    }
                }

                if (typeof parsedAudioUrl !== 'string' || !parsedAudioUrl) {
                    console.error("Invalid media URL format:", mediaUrlStr);
                    return;
                }

                const formattedUrl = parsedAudioUrl.startsWith('/') ? parsedAudioUrl : '/' + parsedAudioUrl;
                audioRef.current.src = `http://${window.location.hostname}:8000${formattedUrl}`;
                setAudioLoadedTrackName(trackIdentifier);
                audioRef.current.play().catch(e => console.error(e));
                setIsPlaying(true);
            } else {
                console.log("No audio found for:", trackIdentifier);
                return;
            }
        } else {
            if (audioRef.current.paused) {
                audioRef.current.play().catch(e => console.error(e));
                setIsPlaying(true);
            } else {
                audioRef.current.pause();
                setIsPlaying(false);
            }
        }
    };


    const formatTrackTime = (time) => {
        if (!time || isNaN(time)) return '0:00';
        const m = Math.floor(time / 60);
        const s = Math.floor(time % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const handleSeek = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        audioRef.current.currentTime = percent * audioDuration;
        setAudioProgress(percent * audioDuration);
    };

    useEffect(() => {
        let isSelecting = false;
        let lastValidRange = null;

        const handleStopPropagation = (e) => {
            if (e.target.closest('.pdf-page-content')) {
                e.stopPropagation();
            }
        };

        const handleTextSelectionComplete = (e) => {
            if (e.target && e.target.closest('.scroll-menu-modal')) return;

            const selection = window.getSelection();
            if (!selection || selection.isCollapsed || selection.toString().trim().length === 0) {
                if (e.target && e.target.closest('.scroll-menu-modal')) return;
                setSelectionMenu(null);
                return;
            }

            const range = selection.getRangeAt(0);
            const commonAncestor = range.commonAncestorContainer;
            const textContentNode = commonAncestor ? (commonAncestor.nodeType === 3 ? commonAncestor.parentElement : commonAncestor).closest('.pdf-page-content') : null;

            if (!textContentNode) {
                setSelectionMenu(null);
                return;
            }

            let textNodes = [];
            if (commonAncestor.nodeType === Node.TEXT_NODE) {
                textNodes.push(commonAncestor);
            } else {
                const treeWalker = document.createTreeWalker(
                    commonAncestor,
                    NodeFilter.SHOW_TEXT,
                    {
                        acceptNode: function(node) {
                            return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                        }
                    }
                );
                while(treeWalker.nextNode()) textNodes.push(treeWalker.currentNode);
            }

            let rects = [];
            if (textNodes.length > 0) {
                textNodes.forEach(node => {
                    const text = node.textContent;
                    let match;
                    const wordRegex = /\S+/g;
                    
                    while ((match = wordRegex.exec(text)) !== null) {
                        let wStart = match.index;
                        let wEnd = match.index + match[0].length;

                        if (node === range.startContainer && wEnd <= range.startOffset) continue;
                        if (node === range.endContainer && wStart >= range.endOffset) continue;

                        let selStart = wStart;
                        let selEnd = wEnd;
                        
                        if (node === range.startContainer) selStart = Math.max(selStart, range.startOffset);
                        if (node === range.endContainer) selEnd = Math.min(selEnd, range.endOffset);

                        if (selStart < selEnd) {
                            const wordRange = document.createRange();
                            wordRange.setStart(node, selStart);
                            wordRange.setEnd(node, selEnd);
                            
                            const wordRects = Array.from(wordRange.getClientRects()).filter(r => r.width > 0 && r.height > 0);
                            rects.push(...wordRects);
                        }
                    }
                });
            } else {
                rects = Array.from(range.getClientRects()).filter(r => r.width > 2 && r.height > 2);
            }

            if (rects.length === 0) {
                setSelectionMenu(null);
                return;
            }

            const pageNode = textContentNode;
            const pageRect = pageNode.getBoundingClientRect();
            const pageNumberStr = pageNode.getAttribute('data-page-number');
            const pageNumber = pageNumberStr ? parseInt(pageNumberStr) : 1;

            const lineRects = [];
            rects.forEach(r => {
                if (r.width === 0 || r.height === 0) return;
                const existing = lineRects.find(lr => {
                    const overlapY = Math.max(0, Math.min(r.bottom, lr.bottom) - Math.max(r.top, lr.top));
                    return overlapY > Math.min(r.height, lr.height) * 0.5;
                });
                if (existing) {
                    existing.left = Math.min(existing.left, r.left);
                    existing.right = Math.max(existing.right, r.right);
                    existing.top = Math.min(existing.top, r.top);
                    existing.bottom = Math.max(existing.bottom, r.bottom);
                    existing.width = existing.right - existing.left;
                    existing.height = existing.bottom - existing.top;
                } else {
                    lineRects.push({ ...r.toJSON() });
                }
            });

            const mappedRects = lineRects.map(r => ({
                top: ((r.top - pageRect.top) / pageRect.height) * 100,
                left: ((r.left - pageRect.left) / pageRect.width) * 100,
                width: (r.width / pageRect.width) * 100,
                height: (r.height / pageRect.height) * 100,
            }));

            let clientX = e.clientX;
            let clientY = e.clientY;
            if (!clientX && e.changedTouches && e.changedTouches.length > 0) {
                clientX = e.changedTouches[0].clientX;
                clientY = e.changedTouches[0].clientY;
            }

            let menuX = clientX;
            let menuY = clientY;

            if (rects.length > 0) {
                const firstRect = rects[0];
                menuX = firstRect.left + firstRect.width / 2;
                menuY = firstRect.top;
            }

            setSelectionMenu({
                x: menuX || window.innerWidth / 2,
                y: menuY || window.innerHeight / 2,
                rects: mappedRects,
                pageNumber: pageNumber,
                text: selection.toString().trim()
            });
        };

        const handleMouseDown = (e) => {
            if (e.target.closest('.pdf-page-content')) {
                isSelecting = true;
                lastValidRange = null;
            }
        };

        const handleMouseMove = (e) => {
            if (!isSelecting) return;

            const selection = window.getSelection();

            if (!selection || selection.rangeCount === 0) return;

            const range = selection.getRangeAt(0);

            const elementUnderCursor = document.elementFromPoint(
                e.clientX,
                e.clientY
            );

            const isText =
                elementUnderCursor &&
                elementUnderCursor.closest('.pdf-page-content');

            // Save last valid text selection
            if (isText) {
                lastValidRange = range.cloneRange();
            } else {
                // User dragged into blank space
                if (lastValidRange) {
                    selection.removeAllRanges();
                    selection.addRange(lastValidRange);
                }
            }
        };

        const handleMouseUp = () => {
            isSelecting = false;
        };

        document.addEventListener('mousedown', handleStopPropagation, true);
        document.addEventListener('touchstart', handleStopPropagation, true);
        document.addEventListener('pointerdown', handleStopPropagation, true);
        document.addEventListener('mouseup', handleTextSelectionComplete);
        document.addEventListener('touchend', handleTextSelectionComplete);

        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousedown', handleStopPropagation, true);
            document.removeEventListener('touchstart', handleStopPropagation, true);
            document.removeEventListener('pointerdown', handleStopPropagation, true);
            document.removeEventListener('mouseup', handleTextSelectionComplete);
            document.removeEventListener('touchend', handleTextSelectionComplete);

            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, []);

    const undoHighlight = () => {
        setHighlights(prev => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            if (last.id && typeof last.id === 'string' && last.id.length > 15) { // Assuming backend UUID is > 15 chars
                axios.delete(`http://${window.location.hostname}:8000/api/highlights/${last.id}`, { withCredentials: true })
                    .catch(err => console.error("Failed to delete highlight:", err));
            }
            return prev.slice(0, -1);
        });
    };

    const deleteHighlight = (id) => {
        setHighlights(prev => prev.filter(h => h.id !== id));
        if (id && typeof id === 'string' && id.length > 15) {
            axios.delete(`http://${window.location.hostname}:8000/api/highlights/${id}`, { withCredentials: true })
                .catch(err => console.error("Failed to delete highlight:", err));
        }
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.ctrlKey && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                undoHighlight();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const captureHighlight = (categoryObj, format, styleOption) => {
        if (!selectionMenu) return;

        if (format === 'copy') {
            navigator.clipboard.writeText(selectionMenu.text || window.getSelection().toString());
            setSelectionMenu(null);
            setTimeout(() => window.getSelection().removeAllRanges(), 0);
            return;
        }

        if (format === 'remove') {
            setHighlights(prev => {
                const toKeep = [];
                const toRemove = [];
                prev.forEach(h => {
                    if (h.pageNumber !== selectionMenu.pageNumber) {
                        toKeep.push(h);
                        return;
                    }
                    const overlaps = h.rects.some(hr =>
                        selectionMenu.rects.some(sr =>
                            !(hr.left > sr.left + sr.width || hr.left + hr.width < sr.left || hr.top > sr.top + sr.height || hr.top + hr.height < sr.top)
                        )
                    );
                    if (overlaps) toRemove.push(h);
                    else toKeep.push(h);
                });

                toRemove.forEach(h => {
                    if (h.id && typeof h.id === 'string' && h.id.length > 15) {
                        axios.delete(`http://${window.location.hostname}:8000/api/highlights/${h.id}`, { withCredentials: true })
                            .catch(err => console.error("Failed to delete highlight:", err));
                    }
                });

                return toKeep;
            });
            setSelectionMenu(null);
            setTimeout(() => window.getSelection().removeAllRanges(), 0);
            return;
        }

        // Ensure format and styleOption are set, with fallbacks for legacy/direct calls
        const isMountain = SEVEN_MOUNTAIN_SPHERES.some(m => m.label === categoryObj.label);
        const finalFormat = format ? format : (isMountain ? 'square' : 'highlight');
        const finalStyleOption = styleOption ? styleOption : (isMountain ? 'solid-3px' : 'hl-5');

        const newHighlight = {
            id: Date.now() + Math.random().toString(36).substr(2, 9),
            color: categoryObj.color,
            label: categoryObj.label,
            format: finalFormat,
            styleOption: finalStyleOption,
            rects: selectionMenu.rects,
            pageNumber: selectionMenu.pageNumber,
            isSquare: finalFormat === 'square' || finalFormat === 'circle',
            text: selectionMenu.text
        };

        // Save to backend
        axios.post('http://' + window.location.hostname + ':8000/api/highlights', {
            book_id: selectedBook.id,
            chapter_id: selectedChapter.id,
            page_number: newHighlight.pageNumber,
            selected_text: newHighlight.text,
            color: newHighlight.color,
            label: newHighlight.label,
            format: newHighlight.format,
            style_option: newHighlight.styleOption,
            rects: newHighlight.rects
        }, { withCredentials: true }).then(res => {
            newHighlight.id = res.data.id; // update with DB id
            setHighlights(prev => [...prev, newHighlight]);
        }).catch(err => {
            console.error("Failed to save highlight:", err);
            // Revert or show error (optimistic update optional, here we just don't add if failed)
        });

        // Touch count for team transformation (scroll/team transformation used)
        StudentService.updateMyTouchCounts({ transformation: 0, team_transformation: 1, klt_reading_plan: 0 })
            .catch(err => console.log('Touch count update skipped:', err?.response?.status));

        // Selection menu is closed by the onClose callback of ScrollMenuPopup,
        // but we ensure the text selection is cleared here.
        setTimeout(() => window.getSelection().removeAllRanges(), 0);
    };

    const groupedBooks = React.useMemo(() => {
        const groups = {};
        const query = searchQuery.toLowerCase().trim();
        booksDB.forEach(book => {
            if (query && !book.name.toLowerCase().includes(query)) return;
            const type = book.book_type || 'Uncategorized';
            if (!groups[type]) groups[type] = [];
            groups[type].push(book);
        });
        return groups;
    }, [booksDB, searchQuery]);

    const location = useLocation();
    const payloadStr = location.state?.payload;
    const filter = location.state?.filter || 'main';
    const initialDayParam = Number(location.state?.initialDay) || null;
    const autoInitRef = useRef(false);

    const parsedPayload = React.useMemo(() => {
        let p = [];
        if (payloadStr) {
            try {
                p = typeof payloadStr === 'string' ? JSON.parse(payloadStr) : payloadStr;
            } catch (e) { }
        }
        if (p && !Array.isArray(p) && typeof p === 'object') {
            if (p._isWrapped && Array.isArray(p.payload)) {
                p = p.payload;
            } else if (Array.isArray(p.chunks)) {
                p = p.chunks;
            } else if (p.fullPlan && Array.isArray(p.fullPlan.chunks)) {
                p = p.fullPlan.chunks;
            }
        }
        if (!Array.isArray(p)) p = [];

        if (filter === 'morning_evening' && p && p.length > 0 && booksDB.length > 0 && chaptersDB.length > 0) {
            const is24x7 = JSON.stringify(p).includes('"m4b"');
            if (is24x7) {
                const { morningEveningChunks } = splitS4Data(p, booksDB, chaptersDB);
                p = morningEveningChunks;
            } else {
                const { morningEveningChunks } = splitS3Data(p, booksDB, chaptersDB);
                p = morningEveningChunks;
            }
        }
        return p;
    }, [payloadStr, filter, booksDB, chaptersDB]);

    const getDayBooksForNode = React.useCallback((dayNode) => {
        if (!dayNode) return [];
        const fullList = [];
        let is24x7 = false;
        try { is24x7 = JSON.stringify(parsedPayload).includes('"m4b"'); } catch (e) { }

        if (filter === 'reading_plan' || Array.isArray(dayNode.morningRaw) || Array.isArray(dayNode.eveningRaw)) {
            const morningRaw = Array.isArray(dayNode.morningRaw)
                ? dayNode.morningRaw.filter(Boolean)
                : [dayNode.m1b, dayNode.m2b, dayNode.m3b_morning].filter(Boolean);
            morningRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'morning' })));

            const eveningRaw = Array.isArray(dayNode.eveningRaw)
                ? dayNode.eveningRaw.filter(Boolean)
                : [dayNode.m3b_evening, dayNode.m3b_slot3].filter(Boolean);
            eveningRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'evening' })));
        } else if (filter === 'morning_evening') {
            if (is24x7) {
                const morningRaw = [dayNode.m1b, dayNode.m2b, dayNode.m3b, dayNode.m4b_morning].filter(Boolean);
                morningRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'morning' })));
                const eveningRaw = [dayNode.m4b_evening].filter(Boolean);
                eveningRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'evening' })));
            } else {
                const morningRaw = [dayNode.m1b, dayNode.m2b, dayNode.m3b_morning].filter(Boolean);
                morningRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'morning' })));
                const eveningRaw = [dayNode.m3b_evening].filter(Boolean);
                eveningRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'evening' })));
            }
        } else {
            const defaultRaw = [dayNode.m1b, dayNode.m2b, dayNode.m3b, dayNode.m3b_morning, dayNode.m3b_evening, dayNode.m3b_slot3, dayNode.m4b].filter(Boolean);
            defaultRaw.forEach(str => explodeBookString(str, booksDB).forEach(b => fullList.push({ name: b, type: 'default' })));
        }

        return fullList;
    }, [parsedPayload, filter, booksDB]);

    const matchBookAndChapter = React.useCallback((bookStr) => {
        if (!bookStr || booksDB.length === 0 || chaptersDB.length === 0) return { dbBook: null, dbChapter: null };
        const parts = bookStr.trim().split(/\s+/);
        const lastPart = parts[parts.length - 1];
        const parsedChap = parseInt(lastPart, 10);
        const chapNum = !isNaN(parsedChap) ? parsedChap : 1;
        const bookName = (!isNaN(parsedChap) ? parts.slice(0, -1).join(' ') : bookStr).trim().toUpperCase();
        const compactName = bookName.replace(/\s+/g, '');

        const dbBook = booksDB.find(b => {
            const bName = (b.name || '').trim().toUpperCase();
            const bShort = (b.short_form || '').trim().toUpperCase();
            return (
                bName === bookName ||
                bName.replace(/\s+/g, '') === compactName ||
                bShort === bookName ||
                bShort.replace(/\s+/g, '') === compactName
            );
        }) || null;

        const dbChapter = dbBook
            ? chaptersDB.find(c => c.book_id === dbBook.id && Number(c.chapter_number) === Number(chapNum)) || null
            : null;
        return { dbBook, dbChapter };
    }, [booksDB, chaptersDB]);

    useEffect(() => {
        autoInitRef.current = false;
    }, [payloadStr, initialDayParam]);

    // Auto-open the selected day's tracks and load the first respective book when redirected from Reading Plan Student View
    useEffect(() => {
        if (autoInitRef.current) return;
        if (!parsedPayload.length || !booksDB.length || !chaptersDB.length) return;
        if (!initialDayParam && filter !== 'reading_plan') return;

        const targetDay = initialDayParam || 1;
        let targetDayObj = null;
        let runningIdx = 0;
        for (const chunk of parsedPayload) {
            if (Array.isArray(chunk?.days)) {
                for (const d of chunk.days) {
                    runningIdx += 1;
                    const dNum = Number(d.day ?? d.dayIndex ?? runningIdx);
                    if (dNum === targetDay) {
                        targetDayObj = d;
                        break;
                    }
                }
            }
            if (targetDayObj) break;
        }
        if (!targetDayObj) return;

        autoInitRef.current = true;
        setExpandedBookId(`day-${targetDay}`);
        setIsSidebarOpen(true);

        const dayBooks = getDayBooksForNode(targetDayObj);
        for (const bookObj of dayBooks) {
            const { dbBook, dbChapter } = matchBookAndChapter(bookObj.name);
            if (dbBook && dbChapter) {
                setSelectedBook(dbBook);
                setSelectedChapter(dbChapter);
                break;
            }
        }
    }, [parsedPayload, booksDB, chaptersDB, initialDayParam, filter, getDayBooksForNode, matchBookAndChapter]);

    const expandedBookChapters = React.useMemo(() => {
        if (!expandedBookId) return [];
        return chaptersDB
            .filter(c => c.book_id === expandedBookId)
            .sort((a, b) => a.chapter_number - b.chapter_number);
    }, [expandedBookId, chaptersDB]);

    // Cleanup: When the user opens the accordion, no chapter should be selected automatically.

    useEffect(() => {
        axios.get('http://' + window.location.hostname + ':8000/api/books', { withCredentials: true })
            .then(res => {
                const sorted = res.data.sort((a, b) => {
                    const orderA = getBiblicalOrder(a.name);
                    const orderB = getBiblicalOrder(b.name);
                    if (orderA !== orderB) return orderA - orderB;
                    return a.name.localeCompare(b.name);
                });
                setBooksDB(sorted);
            })
            .catch(console.error);

        axios.get('http://' + window.location.hostname + ':8000/api/chapters', { withCredentials: true })
            .then(res => setChaptersDB(res.data))
            .catch(console.error);

        axios.get('http://' + window.location.hostname + ':8000/api/contents/list', { withCredentials: true })
            .then(res => setContentDB(res.data))
            .catch(console.error);
    }, []);

    const activePdfUrl = React.useMemo(() => {
        if (!selectedBook || !selectedChapter) return null;
        const content = contentDB.find(c =>
            c.book_id === selectedBook.id && c.chapter_id === selectedChapter.id
        );
        if (content && content.pdf_url) {
            try {
                const pdfs = JSON.parse(content.pdf_url);
                if (Array.isArray(pdfs) && pdfs.length > 0) return `http://${window.location.hostname}:8000${pdfs[0]}`;
                if (typeof pdfs === 'string') return `http://${window.location.hostname}:8000${pdfs}`;
            } catch (e) {
                return `http://${window.location.hostname}:8000${content.pdf_url}`;
            }
        }
        return null;
    }, [selectedBook, selectedChapter, contentDB]);

    const activeJsonUrl = React.useMemo(() => {
        if (!activePdfUrl) return null;
        return activePdfUrl.replace('.pdf', '.json');
    }, [activePdfUrl]);

    const activeContentDBItem = React.useMemo(() => {
        if (!selectedBook || !selectedChapter) return null;
        return contentDB.find(c => c.book_id === selectedBook.id && c.chapter_id === selectedChapter.id);
    }, [selectedBook, selectedChapter, contentDB]);

    const [bookData, setBookData] = useState(null);

    useEffect(() => {
        if (activeJsonUrl) {
            setAspectReady(false);
            axios.get(`${activeJsonUrl}?t=${Date.now()}`, {
                withCredentials: true,
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            })
                .then(res => {
                    setBookData(res.data);
                    setNumPages(res.data.pages.length);
                    setAspectRatio(1.4142);
                    setAspectReady(true);
                })
                .catch(err => {
                    console.error("Failed to load JSON scroll:", err);
                    setBookData(null);
                    setNumPages(null);
                });

            // Fetch highlights for this book and chapter
            if (selectedBook && selectedChapter) {
                axios.get(`http://${window.location.hostname}:8000/api/highlights?book_id=${selectedBook.id}&chapter_id=${selectedChapter.id}&t=${Date.now()}`, {
                    withCredentials: true,
                    headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
                })
                    .then(res => setHighlights(res.data))
                    .catch(err => console.error("Failed to fetch highlights:", err));
            }
        } else {
            setBookData(null);
            setNumPages(null);
            setHighlights([]);
        }
    }, [activeJsonUrl, selectedBook, selectedChapter]);

    const incrementKltTouch = () => {
        StudentService.updateMyTouchCounts({ transformation: 0, team_transformation: 0, klt_reading_plan: 1 })
            .catch(err => console.log('Touch count update skipped:', err?.response?.status));
    };

    const incrementTransformationTouch = () => {
        StudentService.updateMyTouchCounts({ transformation: 1, team_transformation: 0, klt_reading_plan: 0 })
            .catch(err => console.log('Touch count update skipped:', err?.response?.status));
    };

    const onDocumentLoadSuccess = (pdf) => {
        setNumPages(pdf.numPages);
        setCurrentPage(0);

        const targetPagePromise = pdf.numPages > 1 ? pdf.getPage(2) : pdf.getPage(1);
        targetPagePromise.then(page => {
            const viewport = page.getViewport({ scale: 1 });
            const ratio = (viewport.height && viewport.width) ? (viewport.height / viewport.width) : 1.4142;
            setAspectRatio(ratio);
            setAspectReady(true);
        }).catch(err => {
            console.error("Aspect ratio parse fail:", err);
            setAspectReady(true);
        });
    };

    const onPageFlip = (e) => {
        setCurrentPage(e.data);
        if (pageFlipAudioRef.current) {
            pageFlipAudioRef.current.currentTime = 0;
            pageFlipAudioRef.current.play().catch(e => console.log("Audio play blocked by browser:", e));
        }
    };

    useEffect(() => {
        const updateDimensions = () => {
            if (bookContainerRef.current) {
                const containerWidth = bookContainerRef.current.offsetWidth;
                const isMob = window.innerWidth < 768;
                const numPages = isMob ? 1 : 2;

                // Base dimensions purely on width to allow vertical scrolling
                // Leave a little horizontal margin (95% mobile, 90% desktop)
                const maxWidth = isMob ? containerWidth * 0.95 : containerWidth * 0.90;
                const a4Ratio = 1.4142; // height = width * a4Ratio

                let pageWidth = maxWidth / numPages;
                let pageHeight = pageWidth * a4Ratio;

                setPlayerDimensions({
                    width: Math.floor(pageWidth),
                    height: Math.floor(pageHeight)
                });

                setIsMobile(isMob);
            }
        };

        if (aspectReady) {
            updateDimensions();
            setTimeout(updateDimensions, 200);
        }

        window.addEventListener('resize', updateDimensions);
        return () => window.removeEventListener('resize', updateDimensions);
    }, [aspectRatio, aspectReady]);

    const totalPagesToRender = numPages ? (numPages % 2 !== 0 ? numPages + 1 : numPages) : 0;
    const baseWidth = Math.floor(playerDimensions.width);
    const baseHeight = Math.floor(playerDimensions.height);

    const overlappingHighlight = React.useMemo(() => {
        if (!selectionMenu) return null;
        return highlights.find(h =>
            h.pageNumber === selectionMenu.pageNumber &&
            h.text && selectionMenu.text &&
            (h.text.includes(selectionMenu.text) || selectionMenu.text.includes(h.text))
        );
    }, [selectionMenu, highlights]);

    return (
        <div className="fixed inset-0 z-[100] bg-[#0b0f19] flex flex-col font-sans overflow-x-hidden overflow-y-auto">
            <GlobalPDFPageOverrides />
            <GlobalPDFPageOverridesSMT />

            {/* Static SMT-Style Top Navigation Bar */}
            <div className={`w-full shrink-0 min-h-[68px] py-2 md:py-0 bg-[#0b0f19] border-b border-gray-800 flex flex-wrap md:flex-nowrap items-center px-2 sm:px-4 justify-between z-[115] shadow-[0_15px_30px_rgba(0,0,0,0.6)] relative pointer-events-auto gap-y-2 ${isSidebarOpen ? 'hidden' : ''}`}>
                {/* Left Controls */}
                <div className="flex items-center gap-2 sm:gap-4 shrink-0 order-1">
                    <button onClick={() => navigate(-1)} className="bg-gray-800 hover:bg-gray-700 text-white w-10 h-10 rounded-full flex items-center justify-center transition-all border border-gray-600 shrink-0">
                        <i className="pi pi-arrow-left text-lg"></i>
                    </button>
                    <button onClick={() => { setIsSidebarOpen(true); incrementKltTouch(); }} className="bg-blue-600 hover:bg-blue-500 text-white w-10 h-10 rounded-full flex items-center justify-center transition-all border border-blue-400 shrink-0">
                        <i className="pi pi-bars text-lg"></i>
                    </button>
                </div>

                {/* Center Flipping & Tracking Controls */}
                <div className="w-full md:w-auto md:flex-1 flex items-center justify-center min-w-0 px-2 order-3 md:order-2 basis-full md:basis-auto mt-1 md:mt-0 pb-1 md:pb-0">
                    {numPages && (
                        <div className="flex justify-center items-center w-full max-w-4xl min-w-0">
                            <button onClick={() => flipBookRef.current?.pageFlip().flipPrev()} className="bg-[#1a2234] hover:bg-blue-600 text-white w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full shadow-2xl border border-gray-600 transition-all shrink-0">
                                <i className="pi pi-angle-left text-base sm:text-lg font-bold -ml-0.5 sm:-ml-1"></i>
                            </button>
                            <div className="bg-[#1a2234] border border-gray-600 px-2 sm:px-4 py-1.5 sm:py-2 rounded-full flex items-center justify-between shadow-2xl shrink-1 flex-grow-0 w-full max-w-[280px] h-9 sm:h-10 min-w-0 mx-2">
                                {(() => {
                                    // Local Chapter navigation logic
                                    const currentBookChapters = selectedBook ? chaptersDB.filter(c => c.book_id === selectedBook.id).sort((a, b) => a.chapter_number - b.chapter_number) : [];
                                    const chapterIndex = currentBookChapters.findIndex(c => c.id === selectedChapter?.id);
                                    const isFirstChapter = chapterIndex <= 0;
                                    const isLastChapter = chapterIndex === -1 || chapterIndex >= currentBookChapters.length - 1;

                                    return (
                                        <>
                                            <button
                                                onClick={() => { if (!isFirstChapter) setSelectedChapter(currentBookChapters[chapterIndex - 1]); }}
                                                disabled={isFirstChapter}
                                                className={`flex items-center justify-center shrink-0 w-6 h-6 rounded-full transition-colors ${isFirstChapter ? 'opacity-30 cursor-not-allowed' : 'hover:bg-gray-700 hover:text-white text-blue-400'}`}
                                                title="Previous Chapter"
                                            >
                                                <i className="pi pi-step-backward text-[10px]"></i>
                                            </button>

                                            <div className="flex-1 flex justify-between items-center mx-1 sm:mx-2 px-1 sm:px-2 overflow-hidden min-w-0">
                                                <span className="text-white font-black tracking-[0.1em] sm:tracking-[0.15em] text-[11px] sm:text-[13px] uppercase text-center truncate mx-1 sm:mx-2 leading-none flex-1">
                                                    {selectedBook ? `${selectedBook.name.toUpperCase()} ${selectedChapter?.chapter_number || ''}` : 'Select a Book'}
                                                </span>
                                                <span className="text-gray-400 font-bold tracking-widest text-[10px] uppercase whitespace-nowrap pb-[1px] hidden md:inline-block">{numPages} TOTAL PAGES</span>
                                            </div>

                                            <button
                                                onClick={() => { if (!isLastChapter) setSelectedChapter(currentBookChapters[chapterIndex + 1]); }}
                                                disabled={isLastChapter}
                                                className={`flex items-center justify-center shrink-0 w-6 h-6 rounded-full transition-colors ${isLastChapter ? 'opacity-30 cursor-not-allowed' : 'hover:bg-gray-700 hover:text-white text-blue-400'}`}
                                                title="Next Chapter"
                                            >
                                                <i className="pi pi-step-forward text-[10px]"></i>
                                            </button>
                                        </>
                                    );
                                })()}
                            </div>
                            <button onClick={() => flipBookRef.current?.pageFlip().flipNext()} className="bg-[#1a2234] hover:bg-blue-600 text-white w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full shadow-2xl border border-gray-600 transition-all shrink-0">
                                <i className="pi pi-angle-right text-base sm:text-lg font-bold -mr-0.5 sm:-mr-1"></i>
                            </button>
                        </div>
                    )}
                </div>

                {/* Right Placeholder to balance flex */}
                <div className="flex justify-end items-center relative gap-2 pr-0 sm:pr-2 shrink-0 order-2 md:order-3">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={undoHighlight}
                            className="group bg-gray-800 hover:bg-red-600 text-white h-11 px-3 sm:px-4 rounded-full flex items-center border border-gray-600 shadow-xl transition-all duration-300 whitespace-nowrap"
                            title="Undo Last Highlight"
                        >
                            <i className="pi pi-undo text-[16px] shrink-0 transition-transform group-hover:scale-110"></i>
                            <span className="overflow-hidden max-w-0 opacity-0 group-hover:max-w-[80px] group-hover:opacity-100 transition-all duration-500 ease-in-out">
                                <span className="text-[11px] font-black tracking-widest uppercase pl-2">UNDO</span>
                            </span>
                        </button>
                        <button
                            onClick={() => {
                                setShowAudioPlayer(!showAudioPlayer);
                                setShowToolMenu(false);
                                incrementTransformationTouch();
                            }}
                            className="group bg-gray-800 hover:bg-blue-600 text-white h-11 px-3 sm:px-4 rounded-full flex items-center border border-gray-600 shadow-xl transition-all duration-300 whitespace-nowrap"
                        >
                            <i className="pi pi-play-circle text-[16px] shrink-0 transition-transform group-hover:scale-110"></i>
                            <span className="overflow-hidden max-w-0 opacity-0 group-hover:max-w-[100px] group-hover:opacity-100 transition-all duration-500 ease-in-out">
                                <span className="text-[11px] font-black tracking-widest uppercase pl-2">PLAYER</span>
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Sidebar Overlay */}
            <div
                className={`fixed inset-0 bg-black/60 z-50 transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setIsSidebarOpen(false)}
            ></div>

            {/* TIER 1: Book List (Sidebar) Drawer */}
            <div className={`fixed top-0 left-0 h-full w-64 sm:w-72 md:w-80 bg-black text-gray-300 shadow-2xl z-[60] flex flex-col overflow-hidden transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="bg-black flex flex-col justify-start">
                    <div className="px-6 pt-5 pb-3">
                        <div className="flex flex-col w-full">
                            <div className="flex items-center justify-between w-full">
                                {/* Left side: Arrow and NKJV */}
                                <div 
                                    className="flex items-center justify-start text-[#46b5ff] font-bold cursor-pointer hover:text-[#46b5ff]/80 transition-colors -ml-4 w-1/4"
                                    onClick={() => setIsSidebarOpen(false)}
                                >
                                    <i className="pi pi-angle-left text-2xl font-black -ml-1"></i>
                                    <span className="text-[14px] tracking-wide ml-0.5">NKJV</span>
                                </div>
                                
                                {/* Center: Holy Bible */}
                                <div className="flex justify-center w-1/2">
                                    <h2 className="text-[20px] font-bold text-white tracking-wide leading-none mt-1">Holy Bible</h2>
                                </div>
                                
                                {/* Right side: Hamburger menu */}
                                <div className="flex justify-end w-1/4">
                                    <button onClick={() => setIsSidebarOpen(false)} className="text-[#46b5ff] hover:text-[#46b5ff]/80 p-1 mt-1">
                                        <i className="pi pi-bars text-2xl font-bold"></i>
                                    </button>
                                </div>
                            </div>
                            
                            {/* Bottom row: New King James Version */}
                            <div className="flex justify-center w-full mt-1.5">
                                <span className="text-[12px] text-gray-400 font-medium tracking-wide">New King James Version</span>
                            </div>
                        </div>
                    </div>
                    
                    <CurrentDateTimeDisplay />
                    
                    <div className="w-full">
                        <input
                            type="text"
                            placeholder="TRANSFORMATION"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white text-gray-800 text-[15px] text-center tracking-[0.05em] font-['Arial'] py-2 border-none focus:outline-none transition-colors placeholder-gray-500"
                        />
                    </div>
            </div>

                <div className="flex-1 overflow-y-auto px-3 py-4 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {parsedPayload.length > 0 ? (
                        <div className="flex flex-col gap-4">
                            {/* Tracks List (Now ABOVE the Day Grid) */}
                            {(() => {
                                if (!expandedBookId || !expandedBookId.startsWith('day-')) return null;
                                const selectedDayNum = parseInt(expandedBookId.split('-')[1]);
                                let selectedDayObj = null;
                                parsedPayload.forEach(chunk => {
                                    if (chunk.days) {
                                        const match = chunk.days.find(d => d.day === selectedDayNum);
                                        if (match) selectedDayObj = match;
                                    }
                                });

                                if (!selectedDayObj) return null;

                                return (
                                    <div className="bg-[#1a2234] rounded-lg p-3 border border-[#2a3045]">
                                        <div className="flex justify-between items-center border-b border-[#2a3045] mb-3 pb-2">
                                            <h3 className="text-sm font-black text-white tracking-wide">DAY {selectedDayNum} TRACKS</h3>
                                            <button
                                                onClick={() => setExpandedBookId(null)}
                                                className="text-gray-400 hover:text-red-400 transition-colors"
                                                title="Close Tracks"
                                            >
                                                <i className="pi pi-times"></i>
                                            </button>
                                        </div>
                                        <ul className="space-y-1 max-h-60 overflow-y-auto tier1-scroll pr-1">
                                            {(() => {
                                                const fullList = getDayBooksForNode(selectedDayObj);
                                                if (fullList.length === 0) fullList.push({ name: "PROVERBS 1", type: "default" });

                                                return fullList.map((bookObj, bIdx) => {
                                                    const bookStr = bookObj.name;
                                                    const { dbBook, dbChapter } = matchBookAndChapter(bookStr);

                                                    const isSelected = selectedChapter?.id === dbChapter?.id;

                                                    let textColorClass = 'text-gray-400 hover:bg-[#2d3748] hover:text-white';
                                                    if (isSelected) {
                                                        textColorClass = 'bg-[#3b82f6] text-white shadow-[0_0_10px_rgba(59,130,246,0.5)]';
                                                    } else if (bookObj.type === 'morning') {
                                                        textColorClass = 'text-green-400 hover:bg-[#2d3748] hover:text-green-300';
                                                    } else if (bookObj.type === 'evening') {
                                                        textColorClass = 'text-blue-400 hover:bg-[#2d3748] hover:text-blue-300';
                                                    }

                                                    return (
                                                        <li key={bIdx}>
                                                            <button
                                                                onClick={() => {
                                                                    if (dbBook && dbChapter) {
                                                                        setSelectedBook(dbBook);
                                                                        setSelectedChapter(dbChapter);
                                                                        setIsSidebarOpen(false);
                                                                    }
                                                                }}
                                                                className={`w-full text-left px-3 py-2 text-xs font-bold rounded transition-colors ${textColorClass}`}
                                                            >
                                                                {bookStr}
                                                            </button>
                                                        </li>
                                                    );
                                                });
                                            })()}
                                        </ul>
                                    </div>
                                );
                            })()}

                            <div className="bg-[#151a26] p-3 rounded-xl border border-[#2a3045]">
                                <div className={`grid grid-cols-5 gap-y-[15px] gap-x-2`}>
                                    {(() => {
                                        const allDays = [];
                                        parsedPayload.forEach(chunk => {
                                            if (chunk.days) {
                                                chunk.days.forEach(d => allDays.push(d));
                                            }
                                        });
                                        const trackingDays = allDays.length;
                                        return allDays.map((dayObj) => {
                                            const num = dayObj.day;
                                            const isExpanded = expandedBookId === `day-${num}`;
                                            return (
                                                <div key={num} className="flex justify-center">
                                                    <div
                                                        onClick={() => { setExpandedBookId(isExpanded ? null : `day-${num}`); incrementKltTouch(); }}
                                                        className={`flex items-center justify-center font-black transition-all duration-300 select-none text-[13px] sm:text-[14px] rounded-lg ${trackingDays > 30 ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-7 h-7 sm:w-8 sm:h-8'} cursor-pointer ${isExpanded ? 'bg-blue-500 text-white scale-125 ring-2 ring-blue-300' : 'text-white hover:text-blue-200 bg-[#2a3045] hover:bg-[#3b4460]'}`}
                                                        title={`Day ${num}`}
                                                    >
                                                        {num}
                                                    </div>
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>
                            </div>
                        </div>
                    ) : (
                        Object.keys(groupedBooks).map(type => (
                            <div key={type} className="mb-6">
                            {(() => {
                                const rawLabel = type.replace(/-?\s*OT\s*BKS/gi, '').replace(/-?\s*NT\s*BKS/gi, '').trim() || type;
                                const normalizedLabel = rawLabel.toUpperCase().replace(/\s+/g, ' ');
                                const isOldTestament = normalizedLabel === 'OLD TESTAMENT' || normalizedLabel.includes('OLD TESTAMENT');
                                const isNewTestament = normalizedLabel === 'NEW TESTAMENT' || normalizedLabel.includes('NEW TESTAMENT');
                                
                                if (isOldTestament || isNewTestament) {
                                        const title = isOldTestament ? 'Old Testament' : 'New Testament';
                                        return (
                                            <div className="flex items-center bg-black py-3 pr-3 pl-1 mb-3 shadow-md">
                                                <img src="/book_listing.jpeg" alt="Bible" className="w-[80px] h-[80px] object-cover flex-shrink-0 rounded-sm" />
                                                <div className="flex flex-col items-center flex-grow text-center">
                                                    <h3 className="text-[18px] font-bold text-white tracking-wide">
                                                        {title}
                                                    </h3>
                                                    <p className="text-white text-[12px] italic font-serif opacity-90 leading-tight mt-1 px-1">
                                                        Your word is a lamp to my feet <br /> And a light to my path.
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    }

                                    return (
                                        <h3 className="text-xs font-black text-[#8b9bb4] uppercase tracking-widest pl-3 mb-2">
                                            {rawLabel}
                                        </h3>
                                    );
                                })()}
                                <ul className="space-y-1">
                                    {groupedBooks[type].map(book => (
                                        <li key={book.id}>
                                            <button
                                                onClick={() => {
                                                    setExpandedBookId(prev => prev === book.id ? null : book.id);
                                                }}
                                                className={`w-full text-left px-4 py-2.5 rounded-md transition-all duration-200 text-sm font-bold tracking-wide flex justify-between items-center text-white ${expandedBookId === book.id
                                                    ? 'bg-[#547395] shadow-md border-l-4 border-[#c8a165]'
                                                    : 'hover:bg-[#2a3045] border-l-4 border-transparent'
                                                    }`}
                                            >
                                                <span className="truncate pr-2">{book.name}</span>
                                                <span className="text-[10px] opacity-60 bg-black/20 px-2 py-0.5 rounded-full">
                                                    {book.total_chapters || 0} Ch
                                                </span>
                                            </button>

                                            {/* Expandable Chapter Grid */}
                                            {expandedBookId === book.id && (
                                                <div className="grid grid-cols-5 gap-1.5 mt-2 p-1.5 bg-[#0f131c] rounded-md shadow-inner mb-2 mx-2">
                                                    {expandedBookChapters.length > 0 ? (
                                                        expandedBookChapters.map(chapter => (
                                                            <button
                                                                key={chapter.id}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedBook(book);
                                                                    setSelectedChapter(chapter);
                                                                    setIsSidebarOpen(false); // Close sidebar for immersive reading
                                                                    incrementKltTouch();
                                                                }}
                                                                className={`flex items-center justify-center w-full aspect-square rounded font-bold text-sm transition-all duration-200 ${selectedChapter?.id === chapter.id
                                                                    ? 'bg-[#3b82f6] text-white shadow-[0_0_10px_rgba(59,130,246,0.5)]'
                                                                    : 'bg-[#1e2433] text-gray-400 hover:bg-[#2d3748] hover:text-white'
                                                                    }`}
                                                            >
                                                                {chapter.chapter_number}
                                                            </button>
                                                        ))
                                                    ) : (
                                                        <span className="col-span-5 text-[#8b9bb4] text-xs text-center italic py-2">No chapters</span>
                                                    )}
                                                </div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Content Area */}
            <div className={`flex-1 flex flex-col h-full overflow-y-auto relative custom-scrollbar ${activePdfUrl ? 'bg-gray-100' : 'bg-white'}`}>

                {/* TIER 3: Reading Interface (Reader Canvas) */}
                <div className={`flex-1 relative w-full min-h-max ${activePdfUrl ? 'bookindex-reader-bg pb-24' : 'bg-white pb-6'}`} ref={bookContainerRef}>

                    <div className="relative z-10 w-full flex justify-center items-start">
                        {activePdfUrl ? (
                            <div className="w-full h-full flex justify-center items-center">
                                {numPages && aspectReady && (
                                    <div
                                        className="relative mx-auto flex items-center justify-center my-4 md:my-0"
                                        style={{
                                            width: `${isMobile ? baseWidth : baseWidth * 2}px`,
                                            height: `${baseHeight}px`,
                                        }}
                                    >
                                        <div
                                            style={{ width: `${isMobile ? baseWidth : baseWidth * 2}px`, height: `${baseHeight}px` }}
                                            className="shadow-[0_45px_100px_rgba(0,0,0,0.8)] ring-1 ring-[#5c3a21]/50 flex flex-col justify-center items-center bg-[#ffffff] mt-0"
                                        >
                                            <HTMLFlipBook
                                                width={baseWidth}
                                                height={baseHeight}
                                                style={{ width: '100%', height: '100%' }}
                                                size="stretch"
                                                minWidth={100}
                                                maxWidth={9000}
                                                minHeight={100}
                                                maxHeight={9000}
                                                drawShadow={true}
                                                maxShadowOpacity={0.8}
                                                showCover={false}
                                                mobileScrollSupport={true}
                                                disableFlipByClick={true}
                                                useMouseEvents={true}
                                                swipeDistance={30}
                                                showPageCorners={false}
                                                className="mx-auto"
                                                flippingTime={900}
                                                usePortrait={true}
                                                onFlip={onPageFlip}
                                                ref={flipBookRef}
                                            >
                                                {Array.from(new Array(numPages), (_, index) => {
                                                    const pageToRender = index + 1;
                                                    return (
                                                        <PDFPageRender
                                                            key={index}
                                                            pageNumber={pageToRender}
                                                            width={baseWidth}
                                                            pageHighlights={highlights.filter(h => h.pageNumber === pageToRender)}
                                                            pageData={bookData ? bookData.pages[pageToRender - 1] : null}
                                                            onDeleteHighlight={deleteHighlight}
                                                            isMobile={true}
                                                            isTextSelectionMode={isTextSelectionMode}
                                                            onDoubleClick={() => {
                                                                setIsTextSelectionMode(prev => !prev);
                                                            }}
                                                        />
                                                    );
                                                })}
                                            </HTMLFlipBook>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="w-full min-h-[calc(100vh-88px)] flex flex-col items-center justify-center py-4 px-2">
                                <style>{`@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800;900&display=swap');`}</style>

                                {/* Animated SMT Parchment Scroll Unrolling Slowly from Top to Bottom */}
                                <div className="bookindex-scroll-stage relative flex flex-col items-center select-none">
                                    {/* Top Rolled Parchment Cylinder (Fixed Anchor at Top) */}
                                    <div
                                        className="relative w-full overflow-hidden z-20 -mb-[1px] pointer-events-none"
                                        style={{ height: 'calc(var(--scroll-w) * 0.15)' }}
                                    >
                                        <img
                                            src="/scrollimage.png"
                                            alt=""
                                            aria-hidden="true"
                                            className="w-full max-w-none block"
                                            style={{
                                                height: 'calc(var(--scroll-w) * 1.5)',
                                                transform: 'translateY(calc(var(--scroll-w) * -0.132))'
                                            }}
                                        />
                                    </div>

                                    {/* Middle Parchment Body (Smoothly Unrolls Downward from 0 to Full Height) */}
                                    <div className="bookindex-scroll-paper-unroll relative w-full z-10">
                                        {/* Realistic Parchment Paper Texture Slice (Anchored at Top so No Stretching Occurs) */}
                                        <img
                                            src="/scrollimage.png"
                                            alt="Sacred Scroll"
                                            className="w-full max-w-none block pointer-events-none"
                                            style={{
                                                height: 'calc(var(--scroll-w) * 1.5)',
                                                transform: 'translateY(calc(var(--scroll-w) * -0.282))'
                                            }}
                                        />

                                        {/* Subtle Top & Bottom Roller Shadows inside the Unrolling Paper */}
                                        <div
                                            className="pointer-events-none absolute top-0 left-[11%] right-[11%] h-5 z-20"
                                            style={{
                                                background: 'linear-gradient(180deg, rgba(48, 22, 5, 0.38) 0%, transparent 100%)'
                                            }}
                                        />
                                        <div
                                            className="pointer-events-none absolute bottom-0 left-[11%] right-[11%] h-6 z-20"
                                            style={{
                                                background: 'linear-gradient(0deg, rgba(48, 22, 5, 0.42) 0%, transparent 100%)'
                                            }}
                                        />

                                        {/* Sacred SMT Scroll Content — Printed Sequentially After Empty Scroll Opens */}
                                        <div
                                            className="absolute top-0 left-0 w-full flex flex-col items-center justify-evenly text-center text-[#1a0d05] px-[15%] py-[5%] z-10"
                                            style={{ height: 'calc(var(--scroll-w) * 0.785)' }}
                                        >
                                            {/* Top Heading */}
                                            <div className="w-full flex flex-col items-center leading-tight">
                                                <div
                                                    className="bookindex-scroll-cinzel bookindex-print-line font-black tracking-wide drop-shadow-[0_1px_0_rgba(255,244,214,0.65)]"
                                                    style={{
                                                        fontSize: 'calc(var(--scroll-w) * 0.032)',
                                                        animationDelay: '4.15s',
                                                        animationDuration: '0.7s'
                                                    }}
                                                >
                                                    THE POWER OF GOD AND THE —
                                                </div>
                                                <div
                                                    className="bookindex-scroll-cinzel bookindex-print-line font-black tracking-wider flex items-baseline justify-center drop-shadow-[0_1px_0_rgba(255,244,214,0.7)]"
                                                    style={{
                                                        animationDelay: '4.85s',
                                                        animationDuration: '0.65s'
                                                    }}
                                                >
                                                    <span style={{ fontSize: 'calc(var(--scroll-w) * 0.05)' }}>W</span>
                                                    <span style={{ fontSize: 'calc(var(--scroll-w) * 0.035)' }}>ISDOM OF GOD</span>
                                                </div>
                                                <div className="bookindex-print-divider w-[72%] h-[1.5px] bg-gradient-to-r from-transparent via-[#5c3210]/70 to-transparent mt-1.5" />
                                            </div>

                                            {/* 5 Wisdom Pillars (Printed One by One) */}
                                            <div className="flex flex-col items-center w-full gap-[3px]">
                                                {[
                                                    { text: 'Imagination', delay: '5.8s', dur: '0.55s' },
                                                    { text: 'Scriptures to prayer', delay: '6.35s', dur: '0.65s' },
                                                    { text: 'Daily growing in Godliness', delay: '7.0s', dur: '0.7s' },
                                                    { text: 'Obedience to God in action', delay: '7.7s', dur: '0.7s' },
                                                    { text: "Meditating on God's Character", delay: '8.4s', dur: '0.75s' }
                                                ].map((item) => (
                                                    <div
                                                        key={item.text}
                                                        className="bookindex-print-line leading-none flex items-baseline justify-center drop-shadow-[0_1px_0_rgba(255,244,214,0.55)]"
                                                        style={{
                                                            animationDelay: item.delay,
                                                            animationDuration: item.dur
                                                        }}
                                                    >
                                                        <span
                                                            className="bookindex-scroll-cinzel font-black text-[#2a1204]"
                                                            style={{ fontSize: 'calc(var(--scroll-w) * 0.045)' }}
                                                        >
                                                            {item.text.charAt(0)}
                                                        </span>
                                                        <span
                                                            className="bookindex-scroll-times font-bold tracking-wide ml-[1px]"
                                                            style={{ fontSize: 'calc(var(--scroll-w) * 0.034)' }}
                                                        >
                                                            {item.text.slice(1)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Transformation & 7 Mountains (Each Word Printed Sequentially) */}
                                            <div className="w-full flex flex-col items-center gap-1.5">
                                                <div
                                                    className="bookindex-scroll-cinzel bookindex-print-line font-black tracking-widest text-[#2a1204] drop-shadow-[0_1px_0_rgba(255,244,214,0.65)]"
                                                    style={{
                                                        fontSize: 'calc(var(--scroll-w) * 0.04)',
                                                        animationDelay: '9.2s',
                                                        animationDuration: '0.65s'
                                                    }}
                                                >
                                                    TRANSFORMATION
                                                </div>
                                                <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 leading-tight">
                                                    {[
                                                        { name: 'Family', delay: '9.85s' },
                                                        { name: 'Finance', delay: '10.2s' },
                                                        { name: 'Government', delay: '10.55s' },
                                                        { name: 'Spirituality', delay: '10.95s' }
                                                    ].map((sp) => (
                                                        <span
                                                            key={sp.name}
                                                            className="bookindex-print-line inline-flex items-baseline"
                                                            style={{
                                                                animationDelay: sp.delay,
                                                                animationDuration: '0.38s'
                                                            }}
                                                        >
                                                            <span
                                                                className="bookindex-scroll-cinzel font-black"
                                                                style={{ fontSize: 'calc(var(--scroll-w) * 0.036)' }}
                                                            >
                                                                {sp.name.charAt(0)}
                                                            </span>
                                                            <span
                                                                className="bookindex-scroll-times font-bold"
                                                                style={{ fontSize: 'calc(var(--scroll-w) * 0.029)' }}
                                                            >
                                                                {sp.name.slice(1)}
                                                            </span>
                                                        </span>
                                                    ))}
                                                </div>
                                                <div className="flex flex-wrap justify-center gap-x-3.5 gap-y-0.5 leading-tight">
                                                    {[
                                                        { name: 'Talent', delay: '11.35s' },
                                                        { name: 'Training', delay: '11.7s' },
                                                        { name: 'Service', delay: '12.05s' }
                                                    ].map((sp) => (
                                                        <span
                                                            key={sp.name}
                                                            className="bookindex-print-line inline-flex items-baseline"
                                                            style={{
                                                                animationDelay: sp.delay,
                                                                animationDuration: '0.38s'
                                                            }}
                                                        >
                                                            <span
                                                                className="bookindex-scroll-cinzel font-black"
                                                                style={{ fontSize: 'calc(var(--scroll-w) * 0.036)' }}
                                                            >
                                                                {sp.name.charAt(0)}
                                                            </span>
                                                            <span
                                                                className="bookindex-scroll-times font-bold"
                                                                style={{ fontSize: 'calc(var(--scroll-w) * 0.029)' }}
                                                            >
                                                                {sp.name.slice(1)}
                                                            </span>
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Sacred Scroll Declaration (Printed Line by Line) */}
                                            <div className="w-full flex flex-col items-center gap-0.5">
                                                <div
                                                    className="bookindex-scroll-times bookindex-print-line italic font-bold leading-tight text-[#2b1406] opacity-95"
                                                    style={{
                                                        fontSize: 'calc(var(--scroll-w) * 0.025)',
                                                        animationDelay: '12.5s',
                                                        animationDuration: '0.8s'
                                                    }}
                                                >
                                                    I AM HERE TO DO GOD&apos;S WILL and DO WHAT IS
                                                </div>
                                                <div
                                                    className="bookindex-scroll-times bookindex-print-line italic font-bold leading-tight text-[#2b1406] opacity-95"
                                                    style={{
                                                        fontSize: 'calc(var(--scroll-w) * 0.025)',
                                                        animationDelay: '13.3s',
                                                        animationDuration: '0.75s'
                                                    }}
                                                >
                                                    WRITTEN ABOUT ME IN THIS SCROLL
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bottom Rolled Parchment Cylinder (Glides Downward as Paper Unrolls) */}
                                    <div
                                        className="relative w-full overflow-hidden z-20 -mt-[1px] pointer-events-none"
                                        style={{ height: 'calc(var(--scroll-w) * 0.15)' }}
                                    >
                                        <img
                                            src="/scrollimage.png"
                                            alt=""
                                            aria-hidden="true"
                                            className="w-full max-w-none block"
                                            style={{
                                                height: 'calc(var(--scroll-w) * 1.5)',
                                                transform: 'translateY(calc(var(--scroll-w) * -1.066))'
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>


                {/* Ancient Scroll Overlay Rendering! */}
                {selectionMenu && (
                    <ScrollMenuModal
                        isOpen={!!selectionMenu}
                        onSelect={(categoryObj, format, styleOption) => {
                            captureHighlight(categoryObj, format, styleOption);
                        }}
                        onClose={() => {
                            setSelectionMenu(null);
                            window.getSelection().removeAllRanges();
                        }}
                    />
                )}

                {/* Custom Bottom Audio Player Wrapped in Draggable */}
                {showAudioPlayer && (
                    <DraggableWrapper
                        initialX={0}
                        initialY={0}
                        className="fixed bottom-[15vh] left-1/2 w-[90%] max-w-[450px] z-[200]"
                    >
                        {({ direction }) => (
                            <div className="flex flex-col items-center gap-1.5 w-full relative group">
                                {/* Wrapper for children to inherit drag position correctly */}

                                {/* Wisdom Overlay Popup rendered based on direction */}
                                {showWisdomOverlay && (
                                    <div
                                        className={`absolute w-full shadow-[0_10px_30px_rgba(0,0,0,0.5)] rounded-[4px] overflow-hidden ${direction === 'down'
                                                ? 'top-[calc(100%+8px)] animate-slide-down-fade'
                                                : 'bottom-[calc(100%+8px)] animate-slide-up-fade'
                                            }`}
                                        data-nodrag="true"
                                    >
                                        <WisdomOverlay
                                            onPencilClick={(color) => {
                                                setPlayerBgColor(color);
                                            }}
                                            onLetterClick={(color) => {
                                                setPlayerBorderColor(color);
                                            }}
                                        />
                                    </div>
                                )}

                                {/* Player UI */}
                                <div
                                    className="w-full h-[50px] border-[5px] shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex items-center px-3.5 transition-all duration-300 rounded-[8px]"
                                    style={{ backgroundColor: playerBgColor, borderColor: playerBorderColor }}
                                >
                                    {/* Left Side: Play Button */}
                                    <button
                                        onClick={() => { togglePlay(); incrementKltTouch(); }}
                                        className="outline-none mr-2.5 flex items-center shrink-0"
                                        style={{ color: '#000000' }}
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
                                    <div className="flex-1 flex flex-col justify-center gap-0.5 mx-2 relative top-0">
                                        <div
                                            className="w-[98%] mx-auto h-[3px] bg-[#e4baaf]/50 cursor-pointer rounded-full relative hover:h-[4px] transition-all"
                                            onClick={handleSeek}
                                            data-nodrag="true"
                                        >
                                            <div
                                                className="absolute top-0 left-0 h-full bg-[#fe8b80] rounded-full drop-shadow-sm transition-all pointer-events-none"
                                                style={{ width: `${audioDuration ? (audioProgress / audioDuration) * 100 : 0}%` }}
                                            />
                                        </div>

                                        {/* Text row */}
                                        <div className="flex justify-between items-center w-full text-black font-bold text-[12px] tracking-wide mt-0.5 select-none pointer-events-none leading-none">
                                            <span>{formatTrackTime(audioProgress)}</span>
                                            <span className="text-[12px] uppercase tracking-widest leading-none drop-shadow-sm truncate px-1 flex-1 text-center font-black">{selectedBook ? `${selectedBook.name} ${selectedChapter.chapter_number}` : 'Audio'}</span>
                                            <span>{formatTrackTime(audioDuration)}</span>
                                        </div>
                                    </div>

                                    {/* Right Side: Settings & Close */}
                                    <div className="flex items-center gap-0.5 ml-2.5 shrink-0" data-nodrag="true">
                                        <button
                                            onClick={() => setShowWisdomOverlay(!showWisdomOverlay)}
                                            className="hover:rotate-90 transition-all duration-300 outline-none w-7 h-7 flex items-center justify-center relative"
                                            style={{ color: '#000000' }}
                                        >
                                            <i className="pi pi-cog text-[18px]" style={{ color: '#000000' }}></i>
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (audioRef.current && !audioRef.current.paused) {
                                                    audioRef.current.pause();
                                                }
                                                setShowAudioPlayer(false);
                                                setIsPlaying(false);
                                                setShowWisdomOverlay(false);
                                            }}
                                            className="text-black outline-none w-7 h-7 flex items-center justify-center ml-0.5"
                                        >
                                            <i className="pi pi-times-circle text-[18px]"></i>
                                        </button>
                                    </div>
                                </div>

                            </div>
                        )}
                    </DraggableWrapper>
                )}
            </div>
        </div>
    );
};

export default BookIndex;

