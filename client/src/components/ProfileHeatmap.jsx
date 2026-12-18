import { useMemo, useState, useRef, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";

// Platform-specific colour shades matching the Homepage buttons:
// Codeforces: Blue (#7DD3FC / #38BDF8 in dark, #0284C7 in light)
// LeetCode: Orange (#FB923C / #EA580C)
// CodeChef: Purple (#D8B4FE / #C084FC in dark, #9333EA in light)
// Activity tiers: light (1 solve), dark (2 solves), darker (3+ solves)
const COLOR_EMPTY_DARK = "rgba(255, 255, 255, 0.035)";
const BORDER_EMPTY_DARK = "rgba(255, 255, 255, 0.065)";

const COLOR_EMPTY_LIGHT = "rgba(15, 23, 42, 0.06)";
const BORDER_EMPTY_LIGHT = "rgba(15, 23, 42, 0.1)";

const PALETTES_DARK = {
    cf: {
        light: { bg: "rgba(37, 99, 235, 0.38)", border: "rgba(37, 99, 235, 0.6)", glow: "#2563EB" },
        dark: { bg: "#2563EB", border: "#1D4ED8", glow: "#2563EB" },
        darker: { bg: "#1D4ED8", border: "#60A5FA", glow: "#1D4ED8" }
    },
    lc: {
        light: { bg: "rgba(249, 115, 22, 0.38)", border: "rgba(249, 115, 22, 0.6)", glow: "#F97316" },
        dark: { bg: "#F97316", border: "#EA580C", glow: "#F97316" },
        darker: { bg: "#EA580C", border: "#FDBA74", glow: "#EA580C" }
    },
    cc: {
        light: { bg: "rgba(154, 107, 76, 0.42)", border: "rgba(154, 107, 76, 0.65)", glow: "#9A6B4C" },
        dark: { bg: "#9A6B4C", border: "#7C4D32", glow: "#9A6B4C" },
        darker: { bg: "#7C4D32", border: "#C49A7C", glow: "#7C4D32" }
    },
    ac: {
        light: { bg: "rgba(156, 163, 175, 0.35)", border: "rgba(156, 163, 175, 0.58)", glow: "#9CA3AF" },
        dark: { bg: "#9CA3AF", border: "#6B7280", glow: "#9CA3AF" },
        darker: { bg: "#6B7280", border: "#D1D5DB", glow: "#6B7280" }
    },
    twoPlats: {
        light: { bg: "rgba(46, 160, 67, 0.4)", border: "rgba(46, 160, 67, 0.62)", glow: "#2EA043" },
        dark: { bg: "#2EA043", border: "#238636", glow: "#2EA043" },
        darker: { bg: "#238636", border: "#56D364", glow: "#238636" }
    },
    threePlats: {
        light: { bg: "rgba(63, 185, 80, 0.42)", border: "rgba(63, 185, 80, 0.65)", glow: "#3FB950" },
        dark: { bg: "#3FB950", border: "#2EA043", glow: "#3FB950" },
        darker: { bg: "#238636", border: "#7EE787", glow: "#238636" }
    }
};

const PALETTES_LIGHT = {
    cf: {
        light: { bg: "rgba(37, 99, 235, 0.24)", border: "rgba(37, 99, 235, 0.45)", glow: "#2563EB" },
        dark: { bg: "#2563EB", border: "#1D4ED8", glow: "#2563EB" },
        darker: { bg: "#1E40AF", border: "#1E3A8A", glow: "#1E40AF" }
    },
    lc: {
        light: { bg: "rgba(234, 88, 12, 0.26)", border: "rgba(234, 88, 12, 0.48)", glow: "#EA580C" },
        dark: { bg: "#F97316", border: "#EA580C", glow: "#F97316" },
        darker: { bg: "#C2410C", border: "#9A3412", glow: "#C2410C" }
    },
    cc: {
        light: { bg: "rgba(124, 77, 50, 0.28)", border: "rgba(124, 77, 50, 0.5)", glow: "#7C4D32" },
        dark: { bg: "#9A6B4C", border: "#7C4D32", glow: "#9A6B4C" },
        darker: { bg: "#5C3722", border: "#452818", glow: "#5C3722" }
    },
    ac: {
        light: { bg: "rgba(107, 114, 128, 0.26)", border: "rgba(107, 114, 128, 0.48)", glow: "#6B7280" },
        dark: { bg: "#9CA3AF", border: "#6B7280", glow: "#9CA3AF" },
        darker: { bg: "#4B5563", border: "#374151", glow: "#4B5563" }
    },
    twoPlats: {
        light: { bg: "rgba(46, 160, 67, 0.26)", border: "rgba(46, 160, 67, 0.48)", glow: "#2EA043" },
        dark: { bg: "#2EA043", border: "#238636", glow: "#2EA043" },
        darker: { bg: "#196C2E", border: "#114D20", glow: "#196C2E" }
    },
    threePlats: {
        light: { bg: "rgba(35, 134, 54, 0.3)", border: "rgba(35, 134, 54, 0.52)", glow: "#238636" },
        dark: { bg: "#2EA043", border: "#238636", glow: "#2EA043" },
        darker: { bg: "#196C2E", border: "#0F461C", glow: "#196C2E" }
    }
};

const COLOR_CF = "#2563EB";
const COLOR_LC = "#F97316";
const COLOR_CC = "#9A6B4C";
const COLOR_AC = "#9CA3AF";
const COLOR_2PLATS = "#2EA043";
const COLOR_3PLATS = "#3FB950";

function getShadeKey(count) {
    if (count <= 1) return "light";
    if (count === 2) return "dark";
    return "darker";
}

function formatShortDate(d) {
    if (!d) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatRangeText(start, end) {
    if (!start || !end) return "";
    const sStr = formatShortDate(start);
    const eStr = formatShortDate(end);
    if (sStr === eStr) return sStr;
    return `${sStr} – ${eStr}`;
}

export default function ProfileHeatmap({ activityMap = {}, userCreatedAt = null }) {
    const cardRef = useRef(null);
    const scrollWrapperRef = useRef(null);
    const { isDark } = useTheme();
    const [selectedYear, setSelectedYear] = useState("current");
    const [hoveredCell, setHoveredCell] = useState(null);

    const PALETTES = isDark ? PALETTES_DARK : PALETTES_LIGHT;
    const COLOR_EMPTY = isDark ? COLOR_EMPTY_DARK : COLOR_EMPTY_LIGHT;
    const BORDER_EMPTY = isDark ? BORDER_EMPTY_DARK : BORDER_EMPTY_LIGHT;

    // Compute available years: ONLY from the year they registered on the leaderboard up to current year
    const availableYears = useMemo(() => {
        const now = new Date();
        const currentYear = now.getFullYear();

        let startYear = Math.min(2023, currentYear);
        if (userCreatedAt) {
            const parsed = new Date(userCreatedAt).getFullYear();
            if (parsed && !isNaN(parsed) && parsed < startYear) {
                startYear = parsed;
            }
        }

        const years = [];
        for (let y = currentYear; y >= startYear; y--) {
            years.push(String(y));
        }

        return ["current", ...years];
    }, [userCreatedAt]);

    // On mount or year switch, auto-scroll to the latest days (far right) for 'current' on mobile/narrow screens
    useEffect(() => {
        if (scrollWrapperRef.current) {
            if (selectedYear === "current") {
                scrollWrapperRef.current.scrollLeft = scrollWrapperRef.current.scrollWidth;
            } else {
                scrollWrapperRef.current.scrollLeft = 0;
            }
        }
    }, [selectedYear]);

    // Build the calendar grid and calculate all streak & activity statistics according to the selected year
    const {
        weeks,
        monthLabels,
        totalSolves,
        activeDays,
        totalDaysInRange,
        currentStreak,
        currentStreakStart,
        currentStreakEnd,
        longestStreak,
        longestStreakStart,
        longestStreakEnd,
        platformTotals
    } = useMemo(() => {
        const now = new Date();
        const currentYear = now.getFullYear();

        let startDate, endDate;

        if (selectedYear === "current") {
            // Rolling 52 full weeks up to today
            const today = new Date(now);
            today.setHours(23, 59, 59, 999);
            const dayOfWeek = today.getDay(); // 0 is Sunday
            const totalDays = 52 * 7 + dayOfWeek + 1;

            startDate = new Date(today);
            startDate.setDate(today.getDate() - totalDays + 1);
            startDate.setHours(0, 0, 0, 0);
            endDate = today;
        } else {
            const y = parseInt(selectedYear, 10);
            startDate = new Date(y, 0, 1, 0, 0, 0, 0); // Jan 1 of that year
            if (y === currentYear) {
                // Current year: up to today
                const today = new Date(now);
                today.setHours(23, 59, 59, 999);
                endDate = today;
            } else {
                // Historical year: full year ending Dec 31
                endDate = new Date(y, 11, 31, 23, 59, 59, 999);
            }
        }

        // Align startDate to Sunday for visual calendar columns
        const startDay = new Date(startDate);
        while (startDay.getDay() !== 0) {
            startDay.setDate(startDay.getDate() - 1);
        }

        const formatYMD = (d) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${y}-${m}-${day}`;
        };

        const weeksList = [];
        let currentWeek = [];
        const monthPositions = [];
        let lastMonth = -1;

        let total = 0;
        let activeDaysCount = 0;
        let cfTotal = 0;
        let lcTotal = 0;
        let ccTotal = 0;
        let acTotal = 0;

        const cursor = new Date(startDay);
        let colIndex = 0;

        while (cursor <= endDate) {
            const dateStr = formatYMD(cursor);
            const emptyDay = { total: 0, codeforces: 0, leetcode: 0, codechef: 0, atcoder: 0 };
            // Server buckets by local date key
            const inRange = cursor >= startDate && cursor <= endDate;
            const dayData = inRange ? (activityMap[dateStr] || emptyDay) : emptyDay;

            if (inRange) {
                const daySolves = dayData.total || 0;
                total += daySolves;
                if (daySolves > 0) {
                    activeDaysCount++;
                }
                cfTotal += dayData.codeforces || 0;
                lcTotal += dayData.leetcode || 0;
                ccTotal += dayData.codechef || 0;
                acTotal += dayData.atcoder || 0;
            }

            if (cursor.getDay() === 0) {
                const currentMonth = cursor.getMonth();
                if (currentMonth !== lastMonth) {
                    // Skip a partial leading month if fewer than ~2 weeks remain before the next month
                    if (colIndex > 0 || cursor.getDate() <= 14) {
                        const monthName = cursor.toLocaleDateString("en-US", { month: "short" });
                        monthPositions.push({ colIndex, label: monthName });
                    }
                    lastMonth = currentMonth;
                }
            }

            currentWeek.push({
                dateStr,
                date: new Date(cursor),
                dayOfWeek: cursor.getDay(),
                total: dayData.total || 0,
                codeforces: dayData.codeforces || 0,
                leetcode: dayData.leetcode || 0,
                codechef: dayData.codechef || 0,
                atcoder: dayData.atcoder || 0,
                inRange
            });

            if (currentWeek.length === 7) {
                weeksList.push(currentWeek);
                currentWeek = [];
                colIndex++;
            }

            cursor.setDate(cursor.getDate() + 1);
        }

        if (currentWeek.length > 0) {
            weeksList.push(currentWeek);
        }

        const totalDaysCount = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1);

        // --- STREAK CALCULATIONS ---
        // 1. Longest Streak in the active period (startDate to endDate)
        let maxStreak = 0;
        let maxStart = null;
        let maxEnd = null;

        let tempStreak = 0;
        let tempStart = null;

        const streakScan = new Date(startDate);
        while (streakScan <= endDate) {
            const dStr = formatYMD(streakScan);
            const daySolves = activityMap[dStr]?.total || 0;

            if (daySolves > 0) {
                if (tempStreak === 0) {
                    tempStart = new Date(streakScan);
                }
                tempStreak++;
                if (tempStreak > maxStreak) {
                    maxStreak = tempStreak;
                    maxStart = new Date(tempStart);
                    maxEnd = new Date(streakScan);
                }
            } else {
                tempStreak = 0;
                tempStart = null;
            }
            streakScan.setDate(streakScan.getDate() + 1);
        }

        // 2. Current Streak (anchored at today, with ongoing-day buffer for yesterday)
        let currStreak = 0;
        let currStart = null;
        let currEnd = null;

        const isViewingCurrent = selectedYear === "current" || parseInt(selectedYear, 10) === currentYear;

        if (isViewingCurrent) {
            const todayDate = new Date(now);
            todayDate.setHours(0, 0, 0, 0);

            const todayStr = formatYMD(todayDate);
            const todayCount = activityMap[todayStr]?.total || 0;

            let checkCursor = new Date(todayDate);
            if (todayCount === 0) {
                // If today has no submissions yet, check if yesterday was active
                checkCursor.setDate(checkCursor.getDate() - 1);
            }

            const anchorStr = formatYMD(checkCursor);
            if ((activityMap[anchorStr]?.total || 0) > 0) {
                currEnd = new Date(checkCursor);
                while ((activityMap[formatYMD(checkCursor)]?.total || 0) > 0) {
                    currStreak++;
                    currStart = new Date(checkCursor);
                    checkCursor.setDate(checkCursor.getDate() - 1);
                }
            }
        }

        return {
            weeks: weeksList,
            monthLabels: monthPositions,
            totalSolves: total,
            activeDays: activeDaysCount,
            totalDaysInRange: totalDaysCount,
            currentStreak: currStreak,
            currentStreakStart: currStart,
            currentStreakEnd: currEnd,
            longestStreak: maxStreak,
            longestStreakStart: maxStart,
            longestStreakEnd: maxEnd,
            platformTotals: {
                cf: cfTotal,
                lc: lcTotal,
                cc: ccTotal,
                ac: acTotal
            }
        };
    }, [activityMap, selectedYear]);

    function getCellMeta(day) {
        if (!day || !day.total || day.total === 0) {
            return {
                bg: COLOR_EMPTY,
                border: BORDER_EMPTY,
                label: "No solves"
            };
        }

        const hasCf = day.codeforces > 0;
        const hasLc = day.leetcode > 0;
        const hasCc = day.codechef > 0;
        const hasAc = day.atcoder > 0;
        const activeCount = (hasCf ? 1 : 0) + (hasLc ? 1 : 0) + (hasCc ? 1 : 0) + (hasAc ? 1 : 0);

        // Light for 1 question, Dark for 2 questions, Darker for 3+ questions
        const shade = getShadeKey(day.total);
        const fireTile = day.total >= 3
            ? {
                bg: isDark ? "rgba(220, 38, 38, 0.85)" : "#EF4444",
                border: isDark ? "rgba(248, 113, 113, 0.85)" : "#DC2626",
                glow: "#EF4444"
            }
            : null;

        if (activeCount >= 3) {
            return {
                ...(fireTile || PALETTES.threePlats[shade]),
                label: "3+ Platforms"
            };
        }

        if (activeCount === 2) {
            return {
                ...(fireTile || PALETTES.twoPlats[shade]),
                label: "2 Platforms"
            };
        }

        // Exactly 1 platform
        if (hasCf) {
            return {
                ...(fireTile || PALETTES.cf[shade]),
                label: "Codeforces"
            };
        }
        if (hasLc) {
            return {
                ...(fireTile || PALETTES.lc[shade]),
                label: "LeetCode"
            };
        }
        if (hasCc) {
            return {
                ...(fireTile || PALETTES.cc[shade]),
                label: "CodeChef"
            };
        }
        if (hasAc) {
            return {
                ...(fireTile || PALETTES.ac[shade]),
                label: "AtCoder"
            };
        }

        return {
            bg: COLOR_EMPTY,
            border: BORDER_EMPTY,
            label: "No solves"
        };
    }

    // Calculate tooltip positioning and arrow offset inside the card
    let tooltipLeft = hoveredCell ? hoveredCell.x : 0;
    let arrowOffset = 0;
    if (hoveredCell && cardRef.current) {
        const cardWidth = cardRef.current.offsetWidth || 350;
        const tooltipWidth = Math.min(225, Math.max(160, cardWidth - 24));
        const halfWidth = tooltipWidth / 2;
        const minCenter = halfWidth + 8;
        const maxCenter = Math.max(minCenter, cardWidth - halfWidth - 8);

        const clampedCenter = Math.max(minCenter, Math.min(maxCenter, hoveredCell.x));
        tooltipLeft = clampedCenter;
        const rawOffset = hoveredCell.x - clampedCenter;
        arrowOffset = Math.max(-halfWidth + 14, Math.min(halfWidth - 14, rawOffset));
    }

    return (
        <div
            ref={cardRef}
            className="profile-heatmap-card fade-up"
            onClick={() => {
                // Dismiss tooltip on mobile tap outside cell
                if (hoveredCell) setHoveredCell(null);
            }}
        >
            <style>{`
                .profile-heatmap-card {
                    padding: 26px 28px;
                    position: relative;
                    background: rgba(10, 13, 19, 0.72);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 16px;
                    margin-top: 24px;
                    backdrop-filter: blur(20px);
                    -webkit-backdrop-filter: blur(20px);
                    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08);
                }
                .profile-heatmap-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    flex-wrap: wrap;
                    gap: 12px;
                    margin-bottom: 20px;
                }
                .profile-heatmap-stats-bar {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 12px;
                    margin-bottom: 22px;
                }
                .profile-heatmap-stat-box {
                    background: rgba(255, 255, 255, 0.025);
                    border: 1px solid rgba(255, 255, 255, 0.07);
                    border-radius: 12px;
                    padding: 12px 14px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    min-height: 84px;
                    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1),
                                border-color 0.2s cubic-bezier(0.16, 1, 0.3, 1),
                                background 0.2s cubic-bezier(0.16, 1, 0.3, 1),
                                box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                    will-change: transform, box-shadow;
                }
                .profile-heatmap-stat-box:hover {
                    transform: translateY(-2px);
                }
                .profile-heatmap-stat-box:active {
                    transform: translateY(0px) scale(0.99);
                }

                .stat-box-current-streak {
                    background: rgba(251, 146, 60, 0.035);
                    border-color: rgba(251, 146, 60, 0.16);
                }
                .stat-box-current-streak:hover {
                    background: rgba(251, 146, 60, 0.075) !important;
                    border-color: rgba(251, 146, 60, 0.42) !important;
                    box-shadow: 0 10px 24px rgba(251, 146, 60, 0.12), inset 0 1px 0 rgba(251, 146, 60, 0.15) !important;
                }

                .stat-box-longest-streak {
                    background: rgba(252, 211, 77, 0.035);
                    border-color: rgba(252, 211, 77, 0.16);
                }
                .stat-box-longest-streak:hover {
                    background: rgba(252, 211, 77, 0.075) !important;
                    border-color: rgba(252, 211, 77, 0.42) !important;
                    box-shadow: 0 10px 24px rgba(252, 211, 77, 0.12), inset 0 1px 0 rgba(252, 211, 77, 0.15) !important;
                }

                .stat-box-active-days {
                    background: rgba(94, 234, 212, 0.035);
                    border-color: rgba(94, 234, 212, 0.16);
                }
                .stat-box-active-days:hover {
                    background: rgba(94, 234, 212, 0.075) !important;
                    border-color: rgba(94, 234, 212, 0.42) !important;
                    box-shadow: 0 10px 24px rgba(94, 234, 212, 0.12), inset 0 1px 0 rgba(94, 234, 212, 0.15) !important;
                }

                .stat-box-solves {
                    background: rgba(192, 132, 252, 0.035);
                    border-color: rgba(192, 132, 252, 0.16);
                }
                .stat-box-solves:hover {
                    background: rgba(192, 132, 252, 0.075) !important;
                    border-color: rgba(192, 132, 252, 0.42) !important;
                    box-shadow: 0 10px 24px rgba(192, 132, 252, 0.12), inset 0 1px 0 rgba(192, 132, 252, 0.15) !important;
                }

                .profile-year-select {
                    appearance: none;
                    -webkit-appearance: none;
                    -moz-appearance: none;
                    background: rgba(10, 13, 19, 0.72);
                    border: 1px solid rgba(255, 255, 255, 0.12);
                    border-radius: 8px;
                    color: #fff;
                    font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 12.5px;
                    font-weight: 500;
                    padding: 6px 26px 6px 12px;
                    cursor: pointer;
                    outline: none;
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                    transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .profile-year-select:hover {
                    background: rgba(20, 26, 38, 0.9);
                    border-color: rgba(94, 234, 212, 0.45);
                    box-shadow: 0 4px 14px rgba(94, 234, 212, 0.15);
                }
                .profile-year-select:focus,
                .profile-year-select:active {
                    border-color: #5EEAD4;
                    box-shadow: 0 0 0 2px rgba(94, 234, 212, 0.25);
                }

                .profile-stat-platform-pill {
                    transition: all 0.15s ease;
                    cursor: default;
                }
                .profile-stat-platform-pill:hover {
                    filter: brightness(1.2);
                    transform: translateY(-1px);
                }
                .profile-stat-platform-pill:active {
                    transform: translateY(0);
                }

                .profile-legend-item {
                    transition: all 0.15s ease;
                    cursor: default;
                }
                .profile-legend-item:hover {
                    filter: brightness(1.2);
                }

                .profile-cell-interactive:active {
                    transform: scale(1.3) !important;
                }

                .profile-heatmap-controls {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .profile-heatmap-scroll {
                    overflow-x: auto;
                    -webkit-overflow-scrolling: touch;
                    padding-bottom: 6px;
                    scrollbar-width: thin;
                    scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
                }
                .profile-heatmap-scroll::-webkit-scrollbar {
                    height: 4px;
                }
                .profile-heatmap-scroll::-webkit-scrollbar-track {
                    background: transparent;
                }
                .profile-heatmap-scroll::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.18);
                    border-radius: 4px;
                }
                .profile-heatmap-mobile-cue {
                    display: none;
                }

                [data-theme="light"] .profile-heatmap-card {
                    background: #FFFFFF !important;
                    border-color: rgba(15, 23, 42, 0.08) !important;
                    box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.05), 0 8px 10px -6px rgba(15, 23, 42, 0.03) !important;
                }
                [data-theme="light"] .profile-heatmap-stat-box {
                    background: #F8FAFC !important;
                    border-color: rgba(15, 23, 42, 0.08) !important;
                }
                [data-theme="light"] .stat-box-current-streak {
                    background: rgba(234, 88, 12, 0.04) !important;
                    border-color: rgba(234, 88, 12, 0.2) !important;
                }
                [data-theme="light"] .stat-box-current-streak:hover {
                    background: rgba(234, 88, 12, 0.08) !important;
                    border-color: #EA580C !important;
                    box-shadow: 0 8px 20px rgba(234, 88, 12, 0.12) !important;
                }
                [data-theme="light"] .stat-box-longest-streak {
                    background: rgba(217, 119, 6, 0.04) !important;
                    border-color: rgba(217, 119, 6, 0.2) !important;
                }
                [data-theme="light"] .stat-box-longest-streak:hover {
                    background: rgba(217, 119, 6, 0.08) !important;
                    border-color: #D97706 !important;
                    box-shadow: 0 8px 20px rgba(217, 119, 6, 0.12) !important;
                }
                [data-theme="light"] .stat-box-active-days {
                    background: rgba(13, 148, 136, 0.04) !important;
                    border-color: rgba(13, 148, 136, 0.2) !important;
                }
                [data-theme="light"] .stat-box-active-days:hover {
                    background: rgba(13, 148, 136, 0.08) !important;
                    border-color: #0D9488 !important;
                    box-shadow: 0 8px 20px rgba(13, 148, 136, 0.12) !important;
                }
                [data-theme="light"] .stat-box-solves {
                    background: rgba(147, 51, 234, 0.04) !important;
                    border-color: rgba(147, 51, 234, 0.2) !important;
                }
                [data-theme="light"] .stat-box-solves:hover {
                    background: rgba(147, 51, 234, 0.08) !important;
                    border-color: #9333EA !important;
                    box-shadow: 0 8px 20px rgba(147, 51, 234, 0.12) !important;
                }
                [data-theme="light"] .profile-year-select {
                    background: #FFFFFF !important;
                    border-color: rgba(15, 23, 42, 0.16) !important;
                    color: #0F172A !important;
                }
                [data-theme="light"] .profile-year-select:hover {
                    background: #F8FAFC !important;
                    border-color: #0D9488 !important;
                }

                @media (max-width: 860px) {
                    .profile-heatmap-stats-bar {
                        grid-template-columns: repeat(2, 1fr);
                        gap: 10px;
                    }
                }
                @media (max-width: 640px) {
                    .profile-heatmap-card {
                        padding: 18px 14px !important;
                        margin-top: 18px !important;
                    }
                    .profile-heatmap-header {
                        flex-direction: row !important;
                        justify-content: space-between !important;
                        align-items: center !important;
                        gap: 12px !important;
                    }
                    .profile-heatmap-controls {
                        justify-content: flex-end !important;
                    }
                    .profile-heatmap-mobile-cue {
                        display: flex;
                        align-items: center;
                        justify-content: flex-end;
                        gap: 4px;
                        font-size: 11px;
                        color: var(--text-dim, rgba(255, 255, 255, 0.5));
                        font-family: 'Space Grotesk', sans-serif;
                        margin-bottom: 6px;
                    }
                }
                @media (max-width: 480px) {
                    .profile-heatmap-stats-bar {
                        grid-template-columns: 1fr;
                        gap: 8px;
                    }
                }
                [data-theme="light"] .profile-year-select {
                    background: #FFFFFF !important;
                    border-color: rgba(15, 23, 42, 0.16) !important;
                    color: #0F172A !important;
                }
                [data-theme="light"] .profile-year-select:hover {
                    background: #F8FAFC !important;
                    border-color: #0D9488 !important;
                }
                [data-theme="light"] .profile-heatmap-mobile-cue {
                    color: #64748B !important;
                }
                [data-theme="light"] .profile-heatmap-stat-box {
                    background: #FFFFFF !important;
                    border-color: rgba(15, 23, 42, 0.08) !important;
                    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04) !important;
                }
                [data-theme="light"] .profile-stat-platform-pill {
                    background: rgba(15, 23, 42, 0.04) !important;
                }
            `}</style>

            <div className="profile-heatmap-header">
                <div>
                    <div style={styles.eyebrow}>ACTIVITY HEATMAP</div>
                    <div style={styles.subtitle}>
                        {totalSolves} accepted problem{totalSolves === 1 ? "" : "s"} {selectedYear === "current" ? "in the past year" : `in ${selectedYear}`}
                    </div>
                </div>

                <div className="profile-heatmap-controls">
                    {/* Year selector dropdown */}
                    <div style={styles.yearSelectWrap}>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="profile-year-select"
                            aria-label="Select year"
                        >
                            {availableYears.map(y => (
                                <option key={y} value={y} style={styles.yearOption}>
                                    {y === "current" ? "Current" : y}
                                </option>
                            ))}
                        </select>
                        <span style={styles.yearSelectArrow}>▾</span>
                    </div>
                </div>
            </div>

            {/* Mobile Swipe Cue */}
            <div className="profile-heatmap-mobile-cue">
                <span>◀ swipe to view full year ▶</span>
            </div>

            {/* Scrollable calendar view */}
            <div
                ref={scrollWrapperRef}
                style={styles.scrollWrapper}
                className="profile-heatmap-scroll custom-heatmap-scroll"
            >
                <div style={styles.gridContainer}>
                    {/* Month labels along the top */}
                    <div style={styles.monthRow}>
                        <div style={{ width: "24px", flexShrink: 0 }} /> {/* spacer for weekday labels */}
                        <div style={styles.monthLabelsTrack}>
                            {weeks.map((_, wIdx) => {
                                const m = monthLabels.find((item) => item.colIndex === wIdx);
                                return (
                                    <div key={wIdx} style={styles.monthLabelSlot}>
                                        {m && (
                                            <span style={styles.monthLabelText}>
                                                {m.label}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div style={styles.bodyRow}>
                        {/* Weekday indicators */}
                        <div style={styles.weekdayCol}>
                            <span style={styles.weekdayLabel}></span>
                            <span style={styles.weekdayLabel}>Mon</span>
                            <span style={styles.weekdayLabel}></span>
                            <span style={styles.weekdayLabel}>Wed</span>
                            <span style={styles.weekdayLabel}></span>
                            <span style={styles.weekdayLabel}>Fri</span>
                            <span style={styles.weekdayLabel}></span>
                        </div>

                        {/* Weeks columns */}
                        <div style={styles.weeksTrack}>
                            {weeks.map((week, wIdx) => (
                                <div key={wIdx} style={styles.weekColumn}>
                                    {week.map((day, dIdx) => {
                                        const meta = getCellMeta(day);
                                        const isHovered = hoveredCell && hoveredCell.day.dateStr === day.dateStr;

                                        return (
                                            <div
                                                key={dIdx}
                                                className={`profile-cell-interactive${day.total >= 3 ? " heatmap-fire-cell" : ""}`}
                                                style={{
                                                    ...styles.cell,
                                                    background: meta.bg,
                                                    border: `1px solid ${meta.border}`,
                                                    transform: isHovered ? "scale(1.4)" : "scale(1)",
                                                    zIndex: isHovered ? 10 : 1,
                                                    ...(isHovered
                                                        ? { boxShadow: `0 0 10px ${meta.glow || meta.bg}` }
                                                        : day.total >= 3
                                                            ? { animationDelay: `${((wIdx * 5 + dIdx) % 6) * -0.3}s` }
                                                            : { boxShadow: "none" })
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (!cardRef.current) return;
                                                    const cellRect = e.currentTarget.getBoundingClientRect();
                                                    const cardRect = cardRef.current.getBoundingClientRect();
                                                    setHoveredCell({
                                                        day,
                                                        meta,
                                                        x: cellRect.left - cardRect.left + cellRect.width / 2,
                                                        y: cellRect.top - cardRect.top
                                                    });
                                                }}
                                                onMouseEnter={(e) => {
                                                    if (!cardRef.current) return;
                                                    const cellRect = e.currentTarget.getBoundingClientRect();
                                                    const cardRect = cardRef.current.getBoundingClientRect();
                                                    setHoveredCell({
                                                        day,
                                                        meta,
                                                        x: cellRect.left - cardRect.left + cellRect.width / 2,
                                                        y: cellRect.top - cardRect.top
                                                    });
                                                }}
                                                onMouseLeave={() => {
                                                    if (window.matchMedia && window.matchMedia("(hover: hover)").matches) {
                                                        setHoveredCell(null);
                                                    }
                                                }}
                                            >
                                                {day.total >= 3 && (
                                                    <div className="real-fire" aria-hidden="true">
                                                        <span
                                                            className="real-fire-left"
                                                            style={{ animationDelay: `${((wIdx * 3 + dIdx) % 5) * -0.14}s` }}
                                                        />
                                                        <span
                                                            className="real-fire-right"
                                                            style={{ animationDelay: `${((wIdx * 5 + dIdx) % 4) * -0.18}s` }}
                                                        />
                                                        <span
                                                            className="real-fire-outer"
                                                            style={{ animationDelay: `${((wIdx * 7 + dIdx) % 6) * -0.13}s` }}
                                                        />
                                                        <span
                                                            className="real-fire-core"
                                                            style={{ animationDelay: `${((wIdx + dIdx) % 4) * -0.15}s` }}
                                                        />
                                                        <span
                                                            className="real-fire-ember"
                                                            style={{
                                                                "--ember-dx": (wIdx + dIdx) % 2 === 0 ? "2px" : "-2px",
                                                                animationDelay: `${((wIdx * 2 + dIdx) % 5) * -0.23}s`
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Platform & Activity Level Legend */}
            <div style={styles.legendRow}>
                <div style={styles.legendPlatforms}>
                    <div className="profile-legend-item" style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: PALETTES.cf.dark.bg, border: `1px solid ${PALETTES.cf.dark.border}` }} />
                        <span style={styles.legendText}>Codeforces</span>
                    </div>
                    <div className="profile-legend-item" style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: PALETTES.lc.dark.bg, border: `1px solid ${PALETTES.lc.dark.border}` }} />
                        <span style={styles.legendText}>LeetCode</span>
                    </div>
                    <div className="profile-legend-item" style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: PALETTES.cc.dark.bg, border: `1px solid ${PALETTES.cc.dark.border}` }} />
                        <span style={styles.legendText}>CodeChef</span>
                    </div>
                    <div className="profile-legend-item" style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: PALETTES.ac.dark.bg, border: `1px solid ${PALETTES.ac.dark.border}` }} />
                        <span style={styles.legendText}>AtCoder</span>
                    </div>
                    <div className="profile-legend-item" style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: PALETTES.twoPlats.dark.bg, border: `1px solid ${PALETTES.twoPlats.dark.border}` }} />
                        <span style={styles.legendText}>Multi-Platform</span>
                    </div>
                </div>

                <div style={styles.legendScale}>
                    <span style={{ ...styles.legendScaleLabel, color: isDark ? "rgba(255, 255, 255, 0.5)" : "#64748B" }}>Less</span>
                    <span style={{ ...styles.legendCell, background: COLOR_EMPTY, border: `1px solid ${BORDER_EMPTY}` }} title="0 solves" />
                    <span style={{ ...styles.legendCell, background: isDark ? "rgba(255, 255, 255, 0.18)" : "rgba(15, 23, 42, 0.15)", border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(15, 23, 42, 0.25)"}` }} title="1 solve" />
                    <span style={{ ...styles.legendCell, background: isDark ? "rgba(255, 255, 255, 0.5)" : "rgba(15, 23, 42, 0.45)", border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.7)" : "rgba(15, 23, 42, 0.6)"}` }} title="2 solves" />
                    <span style={{ ...styles.legendCell, background: isDark ? "#FFFFFF" : "#0F172A", border: `1px solid ${isDark ? "#FFFFFF" : "#0F172A"}` }} title="3+ solves" />
                    <span style={{ ...styles.legendScaleLabel, color: isDark ? "rgba(255, 255, 255, 0.5)" : "#64748B" }}>More</span>
                </div>
            </div>

            {/* Hover Tooltip display (positioned relative to the card) */}
            {hoveredCell && (
                <div
                    style={{
                        position: "absolute",
                        left: `${tooltipLeft}px`,
                        top: `${Math.max(12, hoveredCell.y - 12)}px`,
                        transform: "translate(-50%, -100%)",
                        zIndex: 100,
                        pointerEvents: "none",
                        background: isDark ? "rgba(12, 16, 23, 0.96)" : "#FFFFFF",
                        backdropFilter: "blur(14px)",
                        WebkitBackdropFilter: "blur(14px)",
                        border: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid rgba(15, 23, 42, 0.12)",
                        borderRadius: "10px",
                        padding: "12px 16px",
                        boxShadow: isDark ? "0 14px 34px rgba(0, 0, 0, 0.8)" : "0 14px 34px rgba(15, 23, 42, 0.12)",
                        width: "225px",
                        maxWidth: "calc(100% - 24px)",
                        boxSizing: "border-box"
                    }}
                >
                    <div style={{ fontSize: "12px", color: isDark ? "rgba(255, 255, 255, 0.6)" : "#64748B", fontFamily: "'Space Grotesk', sans-serif", marginBottom: "4px" }}>
                        {hoveredCell.day.date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                    </div>

                    <div style={{ fontSize: "14px", fontWeight: 700, color: isDark ? "#fff" : "#0F172A", fontFamily: "'Space Grotesk', sans-serif", marginBottom: "6px" }}>
                        {hoveredCell.day.total === 0
                            ? "No questions solved"
                            : `${hoveredCell.day.total} question${hoveredCell.day.total === 1 ? "" : "s"} solved`}
                    </div>

                    {hoveredCell.day.total > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", fontFamily: "'Space Grotesk', sans-serif", borderTop: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(15, 23, 42, 0.08)", paddingTop: "8px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                                <span style={{ color: COLOR_CF, fontWeight: 500 }}>
                                    Codeforces:
                                </span>
                                <strong style={{ color: isDark ? "#fff" : "#0F172A" }}>{hoveredCell.day.codeforces || 0}</strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                                <span style={{ color: COLOR_LC, fontWeight: 500 }}>
                                    LeetCode:
                                </span>
                                <strong style={{ color: isDark ? "#fff" : "#0F172A" }}>{hoveredCell.day.leetcode || 0}</strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                                <span style={{ color: COLOR_CC, fontWeight: 500 }}>
                                    CodeChef:
                                </span>
                                <strong style={{ color: isDark ? "#fff" : "#0F172A" }}>{hoveredCell.day.codechef || 0}</strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                                <span style={{ color: COLOR_AC, fontWeight: 500 }}>
                                    AtCoder:
                                </span>
                                <strong style={{ color: isDark ? "#fff" : "#0F172A" }}>{hoveredCell.day.atcoder || 0}</strong>
                            </div>
                        </div>
                    )}

                    {/* Pointer arrow pointing to the hovered box */}
                    <div
                        style={{
                            position: "absolute",
                            bottom: "-5px",
                            left: `calc(50% + ${arrowOffset}px)`,
                            transform: "translateX(-50%) rotate(45deg)",
                            width: "8px",
                            height: "8px",
                            background: isDark ? "rgba(12, 16, 23, 0.96)" : "#FFFFFF",
                            borderRight: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid rgba(15, 23, 42, 0.12)",
                            borderBottom: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid rgba(15, 23, 42, 0.12)"
                        }}
                    />
                </div>
            )}

        </div>
    );
}

const styles = {
    eyebrow: {
        fontSize: "12.5px",
        fontWeight: 600,
        letterSpacing: "2.5px",
        color: "#5EEAD4",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        textTransform: "uppercase"
    },
    subtitle: {
        fontSize: "15px",
        color: "var(--text-secondary, rgba(255, 255, 255, 0.75))",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        marginTop: "4px"
    },
    statBox: {
        background: "var(--card-bg, rgba(255, 255, 255, 0.025))",
        border: "1px solid var(--card-border, rgba(255, 255, 255, 0.07))",
        borderRadius: "12px",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: "84px"
    },
    statBoxHeader: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "4px"
    },
    statBoxLabel: {
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "1px",
        color: "var(--text-dim, rgba(255, 255, 255, 0.55))",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        textTransform: "uppercase"
    },
    statBoxValue: {
        fontSize: "22px",
        fontWeight: 700,
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        lineHeight: 1.2,
        marginBottom: "4px"
    },
    statBoxUnit: {
        fontSize: "13px",
        fontWeight: 500,
        color: "var(--text-dim, rgba(255, 255, 255, 0.55))",
        marginLeft: "2px"
    },
    statBoxCaption: {
        fontSize: "11.5px",
        color: "var(--text-dim, rgba(255, 255, 255, 0.5))",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
    },
    statBoxPlatformPills: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        flexWrap: "wrap",
        marginTop: "2px"
    },
    statPlatformPill: {
        fontSize: "11px",
        fontWeight: 600,
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        padding: "1px 6px",
        borderRadius: "4px",
        border: "1px solid",
        background: "var(--surface-raised, rgba(255, 255, 255, 0.03))"
    },
    yearSelectWrap: {
        position: "relative",
        display: "inline-flex",
        alignItems: "center"
    },
    yearSelect: {
        appearance: "none",
        WebkitAppearance: "none",
        MozAppearance: "none",
        background: "var(--input-bg, rgba(10, 13, 19, 0.72))",
        border: "1px solid var(--input-border, rgba(255, 255, 255, 0.1))",
        borderRadius: "8px",
        color: "var(--input-text, #fff)",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: "12.5px",
        fontWeight: 500,
        padding: "6px 26px 6px 12px",
        cursor: "pointer",
        outline: "none",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        transition: "border-color 0.15s ease, background 0.15s ease"
    },
    yearSelectArrow: {
        position: "absolute",
        right: "10px",
        fontSize: "10px",
        color: "var(--text-dim, rgba(255, 255, 255, 0.5))",
        pointerEvents: "none"
    },
    yearOption: {
        background: "var(--dropdown-bg, #0c1017)",
        color: "var(--input-text, #fff)",
        fontFamily: "'Space Grotesk', sans-serif"
    },
    scrollWrapper: {
        overflowX: "auto",
        paddingBottom: "4px",
        scrollbarWidth: "thin",
        scrollbarColor: "rgba(255, 255, 255, 0.15) transparent"
    },
    gridContainer: {
        minWidth: "700px",
        display: "flex",
        flexDirection: "column",
        gap: "4px"
    },
    monthRow: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        height: "18px",
        position: "relative"
    },
    monthLabelsTrack: {
        display: "flex",
        gap: "3.5px",
        height: "18px"
    },
    monthLabelSlot: {
        width: "15px",
        flexShrink: 0,
        position: "relative",
        height: "18px"
    },
    monthLabelText: {
        position: "absolute",
        left: 0,
        top: 0,
        whiteSpace: "nowrap",
        fontSize: "12px",
        color: "var(--text-dim, rgba(255, 255, 255, 0.6))",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    },
    bodyRow: {
        display: "flex",
        gap: "8px"
    },
    weekdayCol: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "24px",
        height: "126px",
        paddingTop: "1px"
    },
    weekdayLabel: {
        fontSize: "11px",
        color: "var(--text-dim, rgba(255, 255, 255, 0.55))",
        lineHeight: "15px",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        userSelect: "none"
    },
    weeksTrack: {
        display: "flex",
        gap: "3.5px"
    },
    weekColumn: {
        display: "flex",
        flexDirection: "column",
        gap: "3.5px"
    },
    cell: {
        width: "15px",
        height: "15px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "3.5px",
        cursor: "pointer",
        transition: "transform 0.12s ease, box-shadow 0.12s ease"
    },
    legendRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "14px",
        marginTop: "16px",
        paddingTop: "14px",
        borderTop: "1px solid var(--border, rgba(255, 255, 255, 0.06))"
    },
    legendPlatforms: {
        display: "flex",
        alignItems: "center",
        gap: "14px",
        flexWrap: "wrap"
    },
    legendItem: {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px"
    },
    legendDot: {
        width: "10px",
        height: "10px",
        borderRadius: "2.5px",
        display: "inline-block",
        flexShrink: 0
    },
    legendText: {
        fontSize: "12px",
        color: "var(--text-secondary, rgba(255, 255, 255, 0.7))",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontWeight: 500
    },
    legendScale: {
        display: "inline-flex",
        alignItems: "center",
        gap: "4px"
    },
    legendScaleLabel: {
        fontSize: "11px",
        color: "var(--text-dim, rgba(255, 255, 255, 0.5))",
        fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        padding: "0 4px"
    },
    legendCell: {
        width: "10px",
        height: "10px",
        borderRadius: "2px",
        display: "inline-block"
    }
};
