import {
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components";
import {
  CHART_PALETTE,
  type ChartTheme,
  LineChart,
  type SeriesPoint,
} from "@molcrafts/molplot";
import { useEffect, useRef, useState } from "react";
import {
  lerpSchedule,
  tempPointsToSchedulePoints,
} from "../model/schedule";
import type { SchedulePoint, TempControlPoint } from "../model/types";

const TWEEN_MS = 420;
const CURSOR_SERIES = "cursor";
const T_SERIES = "T";
/** Playhead series: the preset's red, distinct from the schedule's blue. */
const CURSOR_COLOR = CHART_PALETTE[3];

const useStyles = makeStyles({
  // The chart is a fixed light publication surface (molplot "light" ink), so
  // its axes, grid and labels read the same in both host themes.
  host: {
    width: "100%",
    height: "170px",
    marginTop: tokens.spacingVerticalS,
    boxSizing: "border-box",
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralForegroundStaticInverted,
    fontFamily: tokens.fontFamilyBase,
    opacity: 0,
    transform: "translateY(6px)",
    transitionProperty: "opacity, transform, box-shadow",
    transitionDuration: tokens.durationSlower,
    transitionTimingFunction: tokens.curveEasyEase,
    "@media (prefers-reduced-motion: reduce)": {
      transitionProperty: "none",
    },
  },
  shown: { opacity: 1, transform: "none" },
  playing: {
    boxShadow: `0 0 0 ${tokens.strokeWidthThick} ${tokens.colorPaletteRedBorder2}`,
  },
});

/** Draws ticks, titles and legend in the host's font, not the preset's serif. */
class ScheduleLineChart extends LineChart {
  protected override buildSpec(
    theme: ChartTheme,
    size: { width: number; height: number },
  ) {
    const family = getComputedStyle(this.container).fontFamily;
    return super.buildSpec({ ...theme, font: { ...theme.font, family } }, size);
  }
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/**
 * molplot LineChart driven by temperature control points.
 *
 * - Curve series updates with a short tween animation when points change.
 * - Optional playhead (`cursor` series) walks the polyline once when
 *   `playToken` increments (Play schedule button).
 */
export function TempScheduleChart({
  tempPoints,
  playToken = 0,
}: {
  tempPoints: TempControlPoint[];
  /** Bump to replay the walk-along animation. */
  playToken?: number;
}) {
  const styles = useStyles();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<LineChart | null>(null);
  const displayedRef = useRef<SchedulePoint[]>([]);
  const tweenRafRef = useRef<number | null>(null);
  const playRafRef = useRef<number | null>(null);
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Mount chart once
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const initial = tempPointsToSchedulePoints(tempPoints);
    displayedRef.current = initial;
    const chart = new ScheduleLineChart(el, {
      preset: "molplot",
      theme: "light",
      showLegend: false,
      series: [
        {
          id: T_SERIES,
          label: "T schedule",
          mode: "lines+markers",
          width: 2.5,
          initialPoints: initial as SeriesPoint[],
        },
        {
          id: CURSOR_SERIES,
          label: "playhead",
          mode: "lines+markers",
          color: CURSOR_COLOR,
          width: 3,
          opacity: 1,
          // Hidden until Play schedule (empty → no mark)
          initialPoints: [],
        },
      ],
      xAxis: { label: "Step" },
      // "~g": 300, not 300.000000, when every stage holds one temperature.
      yAxis: { label: "Temperature", tickformat: "~g" },
    });
    chartRef.current = chart;
    // Soft entrance: host fades in after first embed
    void chart.ready().then(() => setShown(true));
    return () => {
      if (tweenRafRef.current != null) cancelAnimationFrame(tweenRafRef.current);
      if (playRafRef.current != null) cancelAnimationFrame(playRafRef.current);
      chart.dispose();
      chartRef.current = null;
    };
    // mount once — tempPoints read only for initial series
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tween curve when control points change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const target = tempPointsToSchedulePoints(tempPoints);
    const from = displayedRef.current.length
      ? displayedRef.current
      : target;

    if (tweenRafRef.current != null) {
      cancelAnimationFrame(tweenRafRef.current);
      tweenRafRef.current = null;
    }

    // Skip tween if identical
    if (
      from.length === target.length &&
      from.every(
        (p, i) => p.x === target[i].x && p.y === target[i].y,
      )
    ) {
      return;
    }

    const t0 = performance.now();
    const tick = (now: number) => {
      const u = easeOutCubic(
        Math.min(1, (now - t0) / TWEEN_MS),
      );
      const mid = lerpSchedule(from, target, u);
      displayedRef.current = mid;
      void chart.setSeries(T_SERIES, mid as SeriesPoint[]);
      if (u < 1) {
        tweenRafRef.current = requestAnimationFrame(tick);
      } else {
        displayedRef.current = target;
        tweenRafRef.current = null;
      }
    };
    tweenRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (tweenRafRef.current != null) {
        cancelAnimationFrame(tweenRafRef.current);
        tweenRafRef.current = null;
      }
    };
  }, [tempPoints]);

  // Playhead walk-along animation
  useEffect(() => {
    if (playToken === 0) return;
    const chart = chartRef.current;
    if (!chart) return;
    const path = tempPointsToSchedulePoints(tempPoints);
    if (path.length < 2) return;

    if (playRafRef.current != null) {
      cancelAnimationFrame(playRafRef.current);
      playRafRef.current = null;
    }

    // Arc-length parameterization
    const segs: { x0: number; y0: number; x1: number; y1: number; len: number }[] =
      [];
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const dx = path[i].x - path[i - 1].x;
      const dy = path[i].y - path[i - 1].y;
      // Normalize x (steps) vs y (T) for visual speed — weight step more
      const len = Math.hypot(dx / 1000, dy);
      segs.push({
        x0: path[i - 1].x,
        y0: path[i - 1].y,
        x1: path[i].x,
        y1: path[i].y,
        len,
      });
      total += len;
    }
    if (total <= 0) return;

    const duration = Math.min(2800, Math.max(900, total * 180));
    const t0 = performance.now();
    setPlaying(true);

    const sampleAt = (s: number): SchedulePoint => {
      let remain = s * total;
      for (const seg of segs) {
        if (remain <= seg.len || seg === segs[segs.length - 1]) {
          const u = seg.len > 0 ? Math.min(1, remain / seg.len) : 1;
          return {
            x: seg.x0 + (seg.x1 - seg.x0) * u,
            y: seg.y0 + (seg.y1 - seg.y0) * u,
          };
        }
        remain -= seg.len;
      }
      return path[path.length - 1];
    };

    const tick = (now: number) => {
      const u = easeOutCubic(Math.min(1, (now - t0) / duration));
      const pt = sampleAt(u);
      void chart.setSeries(CURSOR_SERIES, [
        { x: pt.x, y: pt.y },
      ] as SeriesPoint[]);
      if (u < 1) {
        playRafRef.current = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          void chart.setSeries(CURSOR_SERIES, []);
          setPlaying(false);
        }, 400);
        playRafRef.current = null;
      }
    };
    playRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (playRafRef.current != null) {
        cancelAnimationFrame(playRafRef.current);
        playRafRef.current = null;
      }
    };
  }, [playToken, tempPoints]);

  return (
    <div
      ref={hostRef}
      role="img"
      className={mergeClasses(
        styles.host,
        shown && styles.shown,
        playing && styles.playing,
      )}
      aria-label="Temperature schedule (molplot)"
    />
  );
}
