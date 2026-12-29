import React from 'react';
import { WEEKDAY_OPTIONS } from '../../utils/trainingScheduleUtils';

export const BookSegmentsBar = ({
    theme = 'parchment', // 'parchment' | 'leather' | 'green'
    activeSegment,
    setActiveSegment,
    enabledSegments,
    setEnabledSegments,
    segmentBooks,
    segmentPeriods,
    showEditSegments,
    setShowEditSegments,
    toggleSegmentEnabled,
    applySegmentCountPreset,
    clearSegmentBooks,
    setSegmentPeriod,
    toggleSegmentPeriod
}) => {
    const enabledSegList = [1, 2, 3, 4, 5].filter(
        s => enabledSegments[s] || (segmentBooks[s] && segmentBooks[s].length > 0)
    );
    const activeSegCount = enabledSegList.length;

    const isDark = theme === 'leather' || theme === 'green';
    const wrapClass =
        theme === 'parchment'
            ? 'bg-[#f3e6cc] px-3 py-1.5 border-b-2 border-[#c7a96b] flex flex-col gap-2'
            : theme === 'green'
                ? 'bg-[#0f2918]/90 px-3 py-1.5 rounded-[8px] border border-[#c9a679]/75 flex flex-col gap-2 shadow-[inset_0_1px_2px_rgba(255,255,255,0.12),0_2px_4px_rgba(0,0,0,0.6)]'
                : 'bg-[#241208]/85 px-3 py-1.5 rounded-[8px] border border-[#c9a679]/75 flex flex-col gap-2 shadow-[inset_0_1px_2px_rgba(255,255,255,0.12),0_2px_4px_rgba(0,0,0,0.6)]';

    const titleTextClass = isDark ? 'text-[#f2cd79]' : 'text-[#0B2149]';
    const subLabelClass = isDark ? 'text-[#e3c598]' : 'text-[#69512a]';
    const dividerClass = isDark ? 'border-[#c9a679]/35' : 'border-[#d8c39a]';

    return (
        <div className={wrapClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] sm:text-xs font-black uppercase tracking-wider ${titleTextClass}`}>
                        Book Segments:
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-extrabold px-2 py-0.5 rounded bg-[#007020] text-white shadow-sm">
                        {activeSegCount} {activeSegCount === 1 ? 'Segment' : 'Segments'}
                    </span>
                    {showEditSegments && (
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#0B2149] text-[#ffd700] border border-[#d4af37]/60">
                            Editing SEG {activeSegment}
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => setShowEditSegments(prev => !prev)}
                    className={`px-2.5 py-1 rounded text-[10px] sm:text-[11px] font-black uppercase border transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${
                        showEditSegments
                            ? 'bg-[#0B2149] text-[#ffd700] border-[#d4af37]'
                            : isDark
                                ? 'bg-[#f2cd79] hover:bg-[#ffe19c] text-[#2b1212] border-[#8c5f2b]'
                                : 'bg-[#fdfbf6] hover:bg-[#ebd8b7] text-[#0B2149] border-[#a48654]'
                    }`}
                >
                    <i className={`pi ${showEditSegments ? 'pi-check' : 'pi-pencil'} text-[10px]`}></i>
                    <span>{showEditSegments ? 'Done' : 'Edit Segments'}</span>
                </button>
            </div>

            {showEditSegments && (
                <>
                    {/* 1 Seg .. 5 Seg Count Selector */}
                    <div className={`flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t ${dividerClass}`}>
                        <span className={`text-[10px] sm:text-[11px] font-black uppercase ${subLabelClass}`}>
                            Select Number of Segments:
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                            {[1, 2, 3, 4, 5].map(cnt => {
                                const isPresetMatch =
                                    activeSegCount === cnt &&
                                    [1, 2, 3, 4, 5].every(s => Boolean(enabledSegments[s]) === (s <= cnt));
                                return (
                                    <button
                                        key={cnt}
                                        type="button"
                                        onClick={() => applySegmentCountPreset(cnt)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border transition-all cursor-pointer ${
                                            isPresetMatch
                                                ? 'bg-[#007020] text-white border-[#005015] shadow-inner'
                                                : 'bg-[#fdfbf6] hover:bg-[#ebd8b7] text-[#0B2149] border-[#a48654]'
                                        }`}
                                        title={`Configure chart with ${cnt} book ${cnt === 1 ? 'segment' : 'segments'}`}
                                    >
                                        {cnt} Seg
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* 5 Segment Tabs (SEG 1 .. SEG 5) with Morning / Evening Option */}
                    <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 4, 5].map(segNum => {
                            const isSegActive = activeSegment === segNum;
                            const segBookCount = (segmentBooks[segNum] || []).length;
                            const isSegEnabled = Boolean(enabledSegments[segNum]) || segBookCount > 0;
                            const segPeriod = segmentPeriods[segNum] || 'morning';
                            const isEvening = segPeriod === 'evening';
                            return (
                                <div
                                    key={segNum}
                                    onClick={() => {
                                        setActiveSegment(segNum);
                                        setEnabledSegments(prev => ({ ...prev, [segNum]: true }));
                                    }}
                                    className={`rounded-[5px] px-1.5 py-1.5 border flex flex-col items-center justify-between cursor-pointer select-none transition-all relative ${
                                        isSegActive
                                            ? 'bg-[#0B2149] text-white border-[#0B2149] ring-2 ring-[#d4af37] shadow-md'
                                            : isSegEnabled
                                                ? 'bg-[#fdfbf6] hover:bg-[#efe0c4] text-[#0B2149] border-[#8c7355]'
                                                : 'bg-[#e9dec8]/70 hover:bg-[#efe0c4] text-gray-500 border-[#c7b99e] opacity-75'
                                    }`}
                                    title={`Click to select books for Segment ${segNum}`}
                                >
                                    <div className="flex items-center justify-between w-full gap-1">
                                        <input
                                            type="checkbox"
                                            checked={isSegEnabled}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={() => toggleSegmentEnabled(segNum)}
                                            className="w-3 h-3 accent-[#007020] rounded cursor-pointer shrink-0"
                                            title={`Include Segment ${segNum} in chart`}
                                        />
                                        <span className="text-[10px] sm:text-[11px] font-black tracking-tight uppercase truncate">
                                            SEG {segNum}
                                        </span>
                                        {segBookCount > 0 ? (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    clearSegmentBooks(segNum);
                                                }}
                                                title={`Clear Segment ${segNum} books`}
                                                className={`text-[9px] font-black leading-none px-0.5 rounded hover:text-red-500 ${
                                                    isSegActive ? 'text-red-200' : 'text-red-700'
                                                }`}
                                            >
                                                ×
                                            </button>
                                        ) : (
                                            <span className="w-2" />
                                        )}
                                    </div>

                                    {/* Book Count Badge */}
                                    <span
                                        className={`mt-1 text-[9px] sm:text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                                            isSegActive
                                                ? 'bg-[#ffd700] text-[#0B2149]'
                                                : segBookCount > 0
                                                    ? 'bg-[#007020] text-white'
                                                    : isSegEnabled
                                                        ? 'bg-[#e8dcb9] text-[#69512a]'
                                                        : 'bg-gray-200 text-gray-500'
                                        }`}
                                    >
                                        {segBookCount} {segBookCount === 1 ? 'Bk' : 'Bks'}
                                    </span>

                                    {/* Morning / Evening Toggle Button per Segment */}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleSegmentPeriod(segNum);
                                        }}
                                        title={`Segment ${segNum} is set to ${isEvening ? 'Evening' : 'Morning'}. Click to switch.`}
                                        className={`mt-1 w-full py-0.5 px-1 rounded text-[8px] sm:text-[9px] font-black uppercase tracking-tight border transition-all cursor-pointer flex items-center justify-center gap-0.5 ${
                                            isEvening
                                                ? 'bg-[#002060] text-white border-[#3b82f6]'
                                                : 'bg-[#007020] text-white border-[#4ade80]'
                                        }`}
                                    >
                                        <span>{isEvening ? '🌙' : '☀'}</span>
                                        <span>{isEvening ? 'EVEN' : 'MORN'}</span>
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {/* Active Segment Morning / Evening Selector Bar */}
                    <div className={`flex flex-wrap items-center justify-between gap-2 pt-1 border-t ${dividerClass}`}>
                        <span className={`text-[10px] sm:text-[11px] font-black uppercase ${titleTextClass}`}>
                            SEG {activeSegment} Session:
                        </span>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setSegmentPeriod(activeSegment, 'morning')}
                                className={`px-2.5 py-0.5 rounded text-[10px] sm:text-[11px] font-black uppercase border transition-all cursor-pointer flex items-center gap-1 ${
                                    (segmentPeriods[activeSegment] || 'morning') === 'morning'
                                        ? 'bg-[#007020] text-white border-[#005015] shadow-inner'
                                        : 'bg-[#fdfbf6] hover:bg-[#e6f3e6] text-[#007020] border-[#8c7355]'
                                }`}
                            >
                                <span>☀</span>
                                <span>Morning</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSegmentPeriod(activeSegment, 'evening')}
                                className={`px-2.5 py-0.5 rounded text-[10px] sm:text-[11px] font-black uppercase border transition-all cursor-pointer flex items-center gap-1 ${
                                    segmentPeriods[activeSegment] === 'evening'
                                        ? 'bg-[#002060] text-white border-[#001540] shadow-inner'
                                        : 'bg-[#fdfbf6] hover:bg-[#e6ecf5] text-[#002060] border-[#8c7355]'
                                }`}
                            >
                                <span>🌙</span>
                                <span>Evening</span>
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export const WeeklyTrainingDaysPanel = ({
    theme = 'parchment', // 'parchment' | 'leather' | 'green'
    daysPerWeek,
    selectedWeekdays,
    weekdayValidationError,
    setWeekdayValidationError,
    onSelectDaysPerWeek,
    onToggleWeekday,
    onClearWeekdays
}) => {
    const isDark = theme === 'leather' || theme === 'green';

    const containerClass =
        theme === 'parchment'
            ? 'calc-border-4 rounded-lg p-2.5 bg-[#fdfbf6] mb-4'
            : theme === 'green'
                ? 'rounded-[11px] p-2.5 bg-[#0f2918]/90 border-2 border-[#c9a679]/80 shadow-[inset_0_1px_3px_rgba(255,255,255,0.12),0_3px_6px_rgba(0,0,0,0.55)]'
                : 'rounded-[11px] p-2.5 bg-[#2a1409]/90 border-2 border-[#c9a679]/80 shadow-[inset_0_1px_3px_rgba(255,255,255,0.12),0_3px_6px_rgba(0,0,0,0.55)]';

    const headingClass = isDark ? 'text-[#f2cd79]' : 'text-[#0B2149]';
    const subClass = isDark ? 'text-[#e3c598]' : 'text-[#69512a]';
    const dividerClass = isDark ? 'border-[#c9a679]/35' : 'border-[#e2d2b5]';

    return (
        <div className={containerClass}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${headingClass}`}>
                        <i className={`pi pi-calendar-clock ${isDark ? 'text-[#f2cd79]' : 'text-[#007020]'} text-xs`}></i>
                        <span>Weekly Training Days</span>
                    </span>
                    <span
                        className={`text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded shadow-sm ${
                            selectedWeekdays.length === daysPerWeek
                                ? 'bg-[#007020] text-white'
                                : 'bg-[#c00000] text-white'
                        }`}
                    >
                        {selectedWeekdays.length === daysPerWeek
                            ? `${selectedWeekdays.length} / ${daysPerWeek} Selected`
                            : `${selectedWeekdays.length} / ${daysPerWeek} — Pick ${daysPerWeek - selectedWeekdays.length} more`}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={onClearWeekdays}
                    className="px-2 py-0.5 rounded text-[10px] font-black uppercase border border-[#9c2929] text-[#9c2929] bg-white hover:bg-[#fff0f0] transition-all cursor-pointer"
                    title="Clear selected weekdays to pick your own custom days"
                >
                    Clear Days
                </button>
            </div>

            {/* Days Per Week Count Selector (1..7 Days) */}
            <div className={`flex flex-wrap items-center justify-between gap-1.5 pb-2 mb-2 border-b ${dividerClass}`}>
                <span className={`text-[10px] sm:text-[11px] font-black uppercase ${subClass}`}>
                    Days / Week:
                </span>
                <div className="flex flex-wrap items-center gap-1">
                    {[1, 2, 3, 4, 5, 6, 7].map(cnt => {
                        const isActiveCnt = daysPerWeek === cnt;
                        return (
                            <button
                                key={cnt}
                                type="button"
                                onClick={() => onSelectDaysPerWeek(cnt)}
                                className={`px-2 py-1 rounded text-[10px] sm:text-[11px] font-black uppercase border transition-all cursor-pointer ${
                                    isActiveCnt
                                        ? 'bg-[#0B2149] text-[#ffd700] border-[#d4af37] shadow-inner'
                                        : 'bg-[#fbf6ec] hover:bg-[#ebd8b7] text-[#0B2149] border-[#c7a96b]'
                                }`}
                                title={`Schedule ${cnt} ${cnt === 1 ? 'day' : 'days'} per week`}
                            >
                                {cnt} {cnt === 1 ? 'Day' : 'Days'}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 7 Weekday Toggle Buttons (Mon .. Sun) */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {WEEKDAY_OPTIONS.map(wd => {
                    const isChecked = selectedWeekdays.includes(wd.id);
                    return (
                        <button
                            key={wd.id}
                            type="button"
                            onClick={() => onToggleWeekday(wd.id)}
                            title={`${isChecked ? 'Remove' : 'Select'} ${wd.full}`}
                            className={`py-1.5 px-1 rounded-[5px] border text-[11px] sm:text-xs font-black uppercase flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer select-none ${
                                isChecked
                                    ? 'bg-[#007020] text-white border-[#005015] shadow-[inset_2px_2px_4px_rgba(0,0,0,0.35)]'
                                    : 'bg-[#fbf6ec] hover:bg-[#efe0c4] text-[#0B2149] border-[#d3c09b] shadow-sm'
                            }`}
                        >
                            <span>{wd.short}</span>
                            <i
                                className={`pi ${isChecked ? 'pi-check-circle text-[#bbf7d0]' : 'pi-circle text-[#c7b99e]'} text-[10px]`}
                            ></i>
                        </button>
                    );
                })}
            </div>

            {weekdayValidationError && (
                <div className="mt-2 px-2.5 py-1 rounded bg-[#fff0f0] border border-[#dc2626] text-[#b91c1c] text-[10px] sm:text-[11px] font-bold flex items-center justify-between gap-2">
                    <span>{weekdayValidationError}</span>
                    <i
                        className="pi pi-times cursor-pointer text-[10px]"
                        onClick={() => setWeekdayValidationError('')}
                    ></i>
                </div>
            )}
        </div>
    );
};
