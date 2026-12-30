import React, { useMemo, useState } from 'react';
import { formatINR } from '../data/diaryData';

function buildSmoothPath(points, minY = -Infinity, maxY = Infinity) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  const clamp = (v) => Math.min(Math.max(v, minY), maxY);
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function SparklineArea({ data, stroke = '#c084fc', fillTop = 'rgba(192,132,252,0.45)', idSuffix = 's1' }) {
  const safe = data.length >= 2 ? data : [0, ...data, 0];
  const allZero = safe.every((v) => v === 0);
  const w = 180;
  const h = 48;
  const pad = 5;
  const min = Math.min(...safe) * 0.85;
  const max = Math.max(...safe, 1) * 1.08;
  const pts = safe.map((v, i) => ({
    x: (i / (safe.length - 1)) * w,
    y: allZero ? h - 8 : h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2),
  }));
  const linePath = buildSmoothPath(pts, pad, h - pad);
  const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;
  const gradId = `spark-grad-${idSuffix}`;
  const glowId = `spark-glow-${idSuffix}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillTop} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </linearGradient>
        <filter id={glowId} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" filter={`url(#${glowId})`} />
    </svg>
  );
}

export function SparklineBars({ data }) {
  const safe = data.length > 0 ? data : [1, 2, 1, 3, 2, 2, 4];
  const w = 180;
  const h = 48;
  const max = Math.max(...safe, 1);
  const barW = Math.min(8, (w - safe.length * 4) / safe.length);
  const gap = safe.length > 1 ? (w - safe.length * barW) / (safe.length - 1) : 0;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="miniBarA" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="miniBarB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      {safe.map((v, i) => {
        const bh = v === 0 ? 3 : Math.max(6, (v / max) * (h - 6));
        return (
          <rect
            key={i}
            x={i * (barW + gap)}
            y={h - bh}
            width={barW}
            height={bh}
            rx={barW / 2}
            fill={i % 2 === 0 ? 'url(#miniBarA)' : 'url(#miniBarB)'}
            opacity={v === 0 ? 0.35 : 1}
          />
        );
      })}
    </svg>
  );
}

export function SpendingTrendChart({ pointsData, compactInr = false }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const w = 680;
  const h = 232;
  const padL = 52;
  const padR = 18;
  const padT = 22;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const maxRaw = Math.max(...pointsData.map((p) => p.value), 500);
  const maxY = Math.ceil(maxRaw / 500) * 500;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxY * r));

  const points = useMemo(
    () =>
      pointsData.map((d, i) => ({
        x: pointsData.length > 1 ? padL + (i / (pointsData.length - 1)) * innerW : padL + innerW / 2,
        y: padT + innerH - (d.value / (maxY || 1)) * innerH,
        ...d,
      })),
    [pointsData, innerW, innerH, maxY]
  );

  const linePath = useMemo(() => buildSmoothPath(points, padT, padT + innerH), [points, padT, innerH]);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padT + innerH} L ${points[0].x} ${padT + innerH} Z`
      : '';

  const maxIdx = points.reduce((best, p, i) => (p.value > points[best].value ? i : best), 0);
  const activeIdx = hoverIdx !== null && hoverIdx < points.length ? hoverIdx : maxIdx;
  const activePt = points[activeIdx];
  const step = points.length > 1 ? innerW / (points.length - 1) : innerW;

  if (points.length === 0) {
    return <div className="empty-state">No spending recorded for this period yet.</div>;
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
        <defs>
          <linearGradient id="spStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="50%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id="spArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(168, 85, 247, 0.36)" />
            <stop offset="100%" stopColor="rgba(168, 85, 247, 0.01)" />
          </linearGradient>
          <linearGradient id="spBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(34, 211, 238, 0.36)" />
            <stop offset="100%" stopColor="rgba(34, 211, 238, 0.02)" />
          </linearGradient>
          <filter id="spGlow" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {yTicks.map((t) => {
          const y = padT + innerH - (t / (maxY || 1)) * innerH;
          return (
            <g key={t}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="rgba(148,163,224,0.1)" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#6f7a9e" fontSize="10.5">
                {t === 0 ? '₹0' : t >= 1000 ? `₹${(t / 1000).toFixed(t % 1000 === 0 ? 0 : 1)}k` : `₹${t}`}
              </text>
            </g>
          );
        })}

        {activePt && (
          <>
            <rect
              x={activePt.x - 15}
              y={activePt.y}
              width={30}
              height={padT + innerH - activePt.y}
              fill="url(#spBeam)"
              rx="4"
            />
            <line
              x1={activePt.x}
              x2={activePt.x}
              y1={activePt.y}
              y2={padT + innerH}
              stroke="#22d3ee"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.7"
            />
          </>
        )}

        <path d={areaPath} fill="url(#spArea)" />
        <path d={linePath} fill="none" stroke="url(#spStroke)" strokeWidth="2.9" strokeLinecap="round" filter="url(#spGlow)" />

        {points.map((pt, i) => (
          <circle
            key={pt.label + i}
            cx={pt.x}
            cy={pt.y}
            r={i === activeIdx ? 5.2 : 3}
            fill={i === activeIdx ? '#22d3ee' : '#c084fc'}
            stroke={i === activeIdx ? '#e0f2fe' : '#12172a'}
            strokeWidth="2"
          />
        ))}

        {points.map((pt, i) => {
          const showLabel = points.length <= 8 || i % Math.ceil(points.length / 7) === 0 || i === points.length - 1;
          return showLabel ? (
            <text key={`xl-${i}`} x={pt.x} y={h - 6} textAnchor="middle" fill={i === activeIdx ? '#f3f5fc' : '#6f7a9e'} fontSize="11">
              {pt.label}
            </text>
          ) : null;
        })}

        {points.map((pt, i) => (
          <rect
            key={`hit-${i}`}
            x={pt.x - step / 2}
            y={padT}
            width={step}
            height={innerH + 10}
            fill="transparent"
            style={{ cursor: 'crosshair' }}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
          />
        ))}
      </svg>

      {activePt && (
        <div
          className="chart-tooltip"
          style={{
            left: `${Math.min(Math.max((activePt.x / w) * 100, 18), 80)}%`,
            top: `${Math.max((activePt.y / h) * 100 - 28, 0)}%`,
            transform: 'translate(-50%, 0)',
          }}
        >
          <div className="tt-title">{activePt.fullLabel || activePt.label}</div>
          <div className="tt-val">
            <span className="tt-dot" style={{ background: '#22d3ee', boxShadow: '0 0 8px #22d3ee' }} />
            {formatINR(activePt.value, compactInr)}
          </div>
        </div>
      )}
    </div>
  );
}

export function CategoryDonutChart({ items, totalAmount, compactInr = false }) {
  const [activeIdx, setActiveIdx] = useState(null);
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const r = 64;
  const strokeW = 24;
  const circ = 2 * Math.PI * r;

  if (!items || items.length === 0 || totalAmount <= 0) {
    return (
      <div className="empty-state" style={{ padding: '44px 12px' }}>
        Add an expense to see category breakdown.
      </div>
    );
  }

  let offset = 0;
  const segments = items.map((item, idx) => {
    const pct = (item.value / totalAmount) * 100;
    const dash = (pct / 100) * circ;
    const midAngle = ((offset + dash / 2) / circ) * 2 * Math.PI - Math.PI / 2;
    const seg = {
      ...item,
      idx,
      pct: Math.round(pct),
      dash,
      offset,
      lx: cx + Math.cos(midAngle) * r,
      ly: cy + Math.sin(midAngle) * r,
    };
    offset += dash;
    return seg;
  });

  const focused = activeIdx !== null ? segments[activeIdx] : null;

  return (
    <>
      <div className="chart-box donut-box">
        <svg viewBox={`0 0 ${size} ${size}`} width="176" height="176">
          <defs>
            <filter id="donGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={strokeW} />
          <g transform={`rotate(-90 ${cx} ${cy})`} filter="url(#donGlow)">
            {segments.map((seg) => (
              <circle
                key={seg.label}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={activeIdx === seg.idx ? strokeW + 5 : strokeW}
                strokeDasharray={`${Math.max(seg.dash - 2.5, 1)} ${circ}`}
                strokeDashoffset={-seg.offset}
                style={{
                  cursor: 'pointer',
                  transition: 'stroke-width 0.18s ease, opacity 0.18s ease',
                  opacity: activeIdx === null || activeIdx === seg.idx ? 1 : 0.4,
                }}
                onMouseEnter={() => setActiveIdx(seg.idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            ))}
          </g>
          {segments
            .filter((s) => s.pct >= 11)
            .map((seg) => (
              <text
                key={`lbl-${seg.label}`}
                x={seg.lx}
                y={seg.ly + 4}
                textAnchor="middle"
                fill="#0b1120"
                fontSize="10"
                fontWeight="800"
                style={{ pointerEvents: 'none' }}
              >
                {seg.pct}%
              </text>
            ))}
          <text x={cx} y={cy - 3} textAnchor="middle" fill="#f3f5fc" fontSize={focused ? '14' : '12.5'} fontWeight="700">
            {focused ? `${focused.pct}%` : formatINR(totalAmount, true)}
          </text>
          <text x={cx} y={cy + 13} textAnchor="middle" fill="#8b96b8" fontSize="9.5">
            {focused ? focused.label : 'Total Spend'}
          </text>
        </svg>
      </div>

      <div className="donut-legend">
        {segments.slice(0, 6).map((seg) => (
          <div
            key={seg.label}
            className={`legend-item ${activeIdx === seg.idx ? 'active' : ''}`}
            onMouseEnter={() => setActiveIdx(seg.idx)}
            onMouseLeave={() => setActiveIdx(null)}
          >
            <span className="legend-dot" style={{ background: seg.color, boxShadow: `0 0 8px ${seg.color}` }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {seg.label} <strong style={{ color: '#f3f5fc' }}>{compactInr ? formatINR(seg.value, true) : `${seg.pct}%`}</strong>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
