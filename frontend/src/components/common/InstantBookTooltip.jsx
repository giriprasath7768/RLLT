import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';

const InstantBookTooltip = ({ targetSelector = '.book-tooltip-item' }) => {
    const [tip, setTip] = useState(null);
    const activeElRef = useRef(null);

    useEffect(() => {
        const showForElement = (el) => {
            if (!el) {
                activeElRef.current = null;
                setTip(null);
                return;
            }
            const text = (el.getAttribute('data-pr-tooltip') || '').trim();
            if (!text) {
                activeElRef.current = null;
                setTip(null);
                return;
            }
            activeElRef.current = el;
            const rect = el.getBoundingClientRect();
            const showBelow = rect.top < 110;
            const centerX = rect.left + rect.width / 2;
            const clampedX = Math.max(120, Math.min(window.innerWidth - 120, centerX));
            setTip({
                text,
                x: clampedX,
                y: showBelow ? rect.bottom + 8 : rect.top - 8,
                placement: showBelow ? 'bottom' : 'top'
            });
        };

        const handleMouseOver = (e) => {
            const target = e.target && e.target.closest ? e.target.closest(targetSelector) : null;
            if (target) {
                if (activeElRef.current !== target) {
                    showForElement(target);
                }
            }
        };

        const handleMouseOut = (e) => {
            if (!activeElRef.current) return;
            const leaving = e.target && e.target.closest ? e.target.closest(targetSelector) : null;
            if (!leaving || leaving !== activeElRef.current) return;
            const entering = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(targetSelector) : null;
            if (entering === activeElRef.current) return;
            if (entering) {
                showForElement(entering);
            } else {
                activeElRef.current = null;
                setTip(null);
            }
        };

        const handleHide = () => {
            if (activeElRef.current) {
                activeElRef.current = null;
                setTip(null);
            }
        };

        document.addEventListener('mouseover', handleMouseOver, true);
        document.addEventListener('mouseout', handleMouseOut, true);
        window.addEventListener('scroll', handleHide, true);
        window.addEventListener('resize', handleHide);

        return () => {
            document.removeEventListener('mouseover', handleMouseOver, true);
            document.removeEventListener('mouseout', handleMouseOut, true);
            window.removeEventListener('scroll', handleHide, true);
            window.removeEventListener('resize', handleHide);
        };
    }, [targetSelector]);

    if (!tip) return null;

    const isBottom = tip.placement === 'bottom';

    return createPortal(
        <div
            className="fixed z-[99999] pointer-events-none select-none"
            style={{
                left: `${tip.x}px`,
                top: `${tip.y}px`,
                transform: isBottom ? 'translate(-50%, 0%)' : 'translate(-50%, -100%)'
            }}
        >
            <div className="relative bg-[#6195df] text-white font-bold text-[16px] leading-[1.45] text-left px-4 py-2.5 rounded-md shadow-[0_6px_18px_rgba(0,0,0,0.28)] min-w-[190px] max-w-[400px]">
                {tip.text.split('\n').map((line, idx) => {
                    const artMatch = line.match(/^(ART)(\s+.*)?$/i);
                    if (artMatch) {
                        return (
                            <div key={idx}>
                                <span
                                    className="font-black"
                                    style={{
                                        color: '#FE0005',
                                        textShadow: '0 0 1px rgba(255,255,255,0.55)'
                                    }}
                                >
                                    {artMatch[1]}
                                </span>
                                <span className="text-white">{artMatch[2] || ''}</span>
                            </div>
                        );
                    }
                    return <div key={idx}>{line}</div>;
                })}
                {isBottom ? (
                    <span
                        className="absolute left-1/2 -top-[6px] -translate-x-1/2 w-0 h-0"
                        style={{
                            borderLeft: '6px solid transparent',
                            borderRight: '6px solid transparent',
                            borderBottom: '6px solid #6195df'
                        }}
                    />
                ) : (
                    <span
                        className="absolute left-1/2 -bottom-[6px] -translate-x-1/2 w-0 h-0"
                        style={{
                            borderLeft: '6px solid transparent',
                            borderRight: '6px solid transparent',
                            borderTop: '6px solid #6195df'
                        }}
                    />
                )}
            </div>
        </div>,
        document.body
    );
};

export default InstantBookTooltip;
