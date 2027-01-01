import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { useTranslation } from 'react-i18next';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Info,
  AlertCircle,
  Navigation,
  ArrowUpDown,
} from 'lucide-react';
import { getLocalizedName } from '../navigation/dijkstra';

export function FloorMapViewer({
  data,
  activeFloorId,
  onFloorChange,
  routeResult = null,
  startNodeId = null,
  destinationNodeId = null,
  activeStep = null,
  onRoomSelect = null,
  heightClass = 'h-[420px] sm:h-[500px]',
  showLegendButton = true,
  compact = false,
  bottomInsetPx = 0,
  lockedFloorId = null,
  // Admin editor props
  adminMode = false,
  showGraphOverlay = false,
  selectedNodeId = null,
  onNodeClick = null,
  onSvgClick = null,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const transformRef = useRef(null);
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [showLegend, setShowLegend] = useState(false);

  const floors = data?.floors || [];
  const currentFloor = floors.find((f) => f.id === activeFloorId) || floors[0];
  const deptMap = useMemo(
    () => new Map((data?.departments || []).map((d) => [d.id, d])),
    [data?.departments]
  );
  const nodeMap = useMemo(
    () => new Map((data?.nodes || []).map((n) => [n.id, n])),
    [data?.nodes]
  );

  const floorRooms = useMemo(
    () => (data?.rooms || []).filter((r) => r.floorId === activeFloorId),
    [data?.rooms, activeFloorId]
  );

  const floorNodes = useMemo(
    () => (data?.nodes || []).filter((n) => n.floorId === activeFloorId),
    [data?.nodes, activeFloorId]
  );

  const floorEdges = useMemo(() => {
    const floorNodeIds = new Set(floorNodes.map((n) => n.id));
    return (data?.edges || []).filter(
      (e) => floorNodeIds.has(e.from) && floorNodeIds.has(e.to)
    );
  }, [data?.edges, floorNodes]);

  // Route segments on the active floor
  const activeFloorRouteSegments = useMemo(() => {
    if (!routeResult?.found || !routeResult.floorSegments) return [];
    return routeResult.floorSegments.filter((seg) => seg.floorId === activeFloorId);
  }, [routeResult, activeFloorId]);

  // Detect floor transition badge at Lift / Stairs on the active floor
  const floorTransitionBadge = useMemo(() => {
    if (!routeResult?.found || !routeResult.pathNodes) return null;
    const nodes = routeResult.pathNodes;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      if (a.floorId === activeFloorId && b.floorId !== activeFloorId) {
        const goingUp =
          (floors.find((f) => f.id === b.floorId)?.order ?? 0) >
          (floors.find((f) => f.id === a.floorId)?.order ?? 0);
        return {
          x: a.x,
          y: a.y,
          label: `${goingUp ? '↑' : '↓'} ${b.floorId}`,
        };
      }
      if (b.floorId === activeFloorId && a.floorId !== activeFloorId) {
        return {
          x: b.x,
          y: b.y,
          label: `From ${a.floorId}`,
        };
      }
    }
    return null;
  }, [routeResult, activeFloorId, floors]);

  const startNode = startNodeId ? nodeMap.get(startNodeId) : null;
  const destNode = destinationNodeId ? nodeMap.get(destinationNodeId) : null;

  // Fit active floor route segment cleanly above bottom sheet
  const fitActiveSegment = useCallback(
    (animateMs = 320) => {
      const api = transformRef.current;
      const box = containerRef.current;
      if (!api || !box || adminMode) return;

      const cw = box.clientWidth;
      const ch = box.clientHeight;
      if (!cw || !ch) return;

      const segNodes = activeFloorRouteSegments.flatMap((s) => s.nodes);
      if (segNodes.length === 0) {
        api.resetTransform(animateMs);
        return;
      }

      // Compute SVG-space bounding box of this floor's route segment
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of segNodes) {
        if (n.x < minX) minX = n.x;
        if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.y > maxY) maxY = n.y;
      }

      const pad = 115;
      minX = Math.max(0, minX - pad);
      maxX = Math.min(1000, maxX + pad);
      minY = Math.max(0, minY - pad);
      maxY = Math.min(680, maxY + pad);

      const bboxW = Math.max(240, maxX - minX);
      const bboxH = Math.max(180, maxY - minY);

      // Base SVG rendered size inside container (preserveAspectRatio="xMidYMid meet")
      const baseScale = Math.min(cw / 1000, ch / 680);
      const renderedW = 1000 * baseScale;
      const renderedH = 680 * baseScale;
      const offsetX = (cw - renderedW) / 2;
      const offsetY = (ch - renderedH) / 2;

      const usableH = Math.max(160, ch - bottomInsetPx);
      const targetScale = Math.min(
        2.4,
        Math.max(1.0, Math.min(cw / (bboxW * baseScale), usableH / (bboxH * baseScale)) * 0.88)
      );

      const centerX = ((minX + maxX) / 2) * baseScale + offsetX;
      const centerY = ((minY + maxY) / 2) * baseScale + offsetY;

      const tx = cw / 2 - centerX * targetScale;
      const ty = usableH / 2 - centerY * targetScale;

      api.setTransform(tx, ty, targetScale, animateMs);
    },
    [activeFloorRouteSegments, adminMode, bottomInsetPx]
  );

  useEffect(() => {
    const timer = setTimeout(() => fitActiveSegment(320), 60);
    return () => clearTimeout(timer);
  }, [fitActiveSegment, activeFloorId]);

  const handleSvgClick = (e) => {
    if (!adminMode || !onSvgClick || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 680);
    onSvgClick({ x, y, floorId: activeFloorId });
  };

  const routeRevealKey = `${activeFloorId}-${routeResult?.pathNodeIds?.join('-') || 'none'}`;

  return (
    <div className="relative w-full h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden select-none">
      {/* Demo Unverified Map Notice */}
      {currentFloor?.unverifiedDemo && !compact && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs text-amber-900">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="truncate font-medium">{t('app.demoNotice')}</span>
        </div>
      )}

      {/* Floor Switcher Pill Bar (shows only locked floor in single-floor QR mode) */}
      <div className="absolute top-10 sm:top-11 left-2.5 sm:left-3 z-20 flex flex-col gap-1.5">
        <div className="bg-white/95 backdrop-blur-md p-1 rounded-xl shadow-md border border-slate-200 flex items-center gap-1" role="group" aria-label="Floor selector">
          {(lockedFloorId ? floors.filter((f) => f.id === lockedFloorId) : floors).map((f) => {
            const active = f.id === activeFloorId;
            const hasRouteOnFloor = routeResult?.floorSegments?.some(
              (s) => s.floorId === f.id
            );
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFloorChange?.(f.id)}
                className={`relative ${lockedFloorId ? 'px-3 h-10 sm:h-11' : 'w-10 h-10 sm:w-11 sm:h-11'} rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center ${
                  active
                    ? 'bg-[#08783E] text-white shadow-xs'
                    : 'text-[#142D21] hover:bg-[#EAF7EF]'
                }`}
                title={getLocalizedName(f, lang)}
              >
                {lockedFloorId ? getLocalizedName(f, lang) : f.shortLabel}
                {hasRouteOnFloor && !active && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16A34A] ring-2 ring-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating Map Controls */}
      <div className="absolute top-10 sm:top-11 right-2.5 sm:right-3 z-20 flex flex-col gap-1.5">
        <div className="bg-white/95 backdrop-blur-md p-1 rounded-xl shadow-md border border-slate-200 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => transformRef.current?.zoomIn()}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-[#142D21] hover:bg-[#EAF7EF] transition cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => transformRef.current?.zoomOut()}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-[#142D21] hover:bg-[#EAF7EF] transition cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fitActiveSegment(250)}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-[#142D21] hover:bg-[#EAF7EF] transition cursor-pointer"
            aria-label="Fit route or floor to screen"
            title="Fit to screen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {showLegendButton && (
          <button
            type="button"
            onClick={() => setShowLegend((v) => !v)}
            aria-expanded={showLegend}
            className={`w-11 h-11 rounded-xl shadow-md border flex items-center justify-center transition cursor-pointer self-end ${
              showLegend
                ? 'bg-[#08783E] text-white border-[#08783E]'
                : 'bg-white/95 text-[#142D21] border-slate-200 hover:bg-[#EAF7EF]'
            }`}
            aria-label="Toggle map legend"
          >
            <Info className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Interactive Zoom/Pan SVG Canvas */}
      <div ref={containerRef} className={`w-full ${heightClass} bg-[#F8FAFC]`}>
        <TransformWrapper
          ref={transformRef}
          initialScale={1}
          minScale={0.75}
          maxScale={3.5}
          centerOnInit
          wheel={{ step: 0.12 }}
          panning={{ disabled: adminMode && Boolean(onSvgClick) }}
        >
          <TransformComponent
            wrapperStyle={{ width: '100%', height: '100%' }}
            contentStyle={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg
              ref={svgRef}
              viewBox="0 0 1000 680"
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-full max-w-full max-h-full touch-none"
              onClick={handleSvgClick}
              role="img"
              aria-label={`${getLocalizedName(currentFloor, lang)} Indoor Map`}
            >
              <defs>
                <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
                </pattern>
                <marker
                  id="routeArrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="4.5"
                  markerHeight="4.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#FFFFFF" />
                </marker>
              </defs>

              {/* Background grid */}
              <rect x="0" y="0" width="1000" height="680" fill="#F8FAFC" />
              <rect x="0" y="0" width="1000" height="680" fill="url(#gridPattern)" opacity="0.55" />

              {/* Outer Building Footprint */}
              <rect
                x="40"
                y="40"
                width="920"
                height="600"
                rx="18"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="4"
              />

              {/* Floor-Specific Walkable Corridors Layer */}
              {activeFloorId === 'GF' ? (
                <g>
                  <g fill="#EEF4F0" stroke="#CBD5E1" strokeWidth="1.5">
                    {/* Central North-South Spine */}
                    <rect x="446" y="42" width="48" height="565" rx="8" />
                    {/* Entrance East-West Corridor (Reception <-> Entrance <-> Waiting) */}
                    <rect x="305" y="588" width="380" height="36" rx="8" />
                    {/* Fountain East-West Corridor (Implant B-Block <-> Fountain <-> Dept 1 D-Block) */}
                    <rect x="210" y="484" width="580" height="42" rx="8" />
                    {/* D-Block North Bypass Loop */}
                    <rect x="470" y="418" width="270" height="34" rx="8" />
                    <rect x="702" y="418" width="36" height="108" rx="8" />
                    {/* X-Ray & Lift Cross Corridor */}
                    <rect x="405" y="208" width="105" height="34" rx="6" />
                    {/* Anatomy & 3A Cross Corridor */}
                    <rect x="325" y="132" width="185" height="36" rx="6" />
                    {/* Top North Corridor (Female Restroom <-> Stairs <-> 3B) */}
                    <rect x="415" y="44" width="275" height="36" rx="8" />
                  </g>

                  {/* Ground Floor Subtle Centerline Guides */}
                  <g stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 6" opacity="0.75">
                    <line x1="470" y1="62" x2="470" y2="605" />
                    <line x1="215" y1="505" x2="785" y2="505" />
                    <line x1="470" y1="435" x2="720" y2="435" />
                    <line x1="720" y1="435" x2="720" y2="505" />
                    <line x1="330" y1="150" x2="505" y2="150" />
                    <line x1="420" y1="62" x2="685" y2="62" />
                  </g>

                  {/* Block Labels matching RVSDCH Diagram */}
                  <text x="235" y="455" fill="#334155" fontSize="12" fontWeight="800">{t('map.blockB')}</text>
                  <text x="245" y="418" fill="#334155" fontSize="12" fontWeight="800">{t('map.blockC')}</text>
                  <text x="865" y="438" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="800">{t('map.blockD')}</text>

                  {/* Top Way to First Floor Arrow */}
                  <text x="530" y="34" fill="#064E2B" fontSize="9.5" fontWeight="800">{t('map.wayToFirst')}</text>

                  {/* Entrance RVSDCH Arch */}
                  <rect x="380" y="608" width="180" height="30" rx="6" fill="#08783E" />
                  <text x="470" y="627" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="800">
                    {t('map.entrance')}
                  </text>

                  {/* Central Fountain Roundabout */}
                  <circle cx="470" cy="505" r="44" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
                  <circle cx="470" cy="505" r="30" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="1.5" />
                  <text x="470" y="509" textAnchor="middle" fill="#0369A1" fontSize="9.5" fontWeight="800">
                    {t('map.fountain')}
                  </text>
                </g>
              ) : (
                <>
                  <g fill="#EEF4F0" stroke="#CBD5E1" strokeWidth="1.5">
                    <rect x="235" y="310" width="530" height="60" rx="10" />
                    <rect x="470" y="165" width="60" height="175" rx="8" />
                    <rect
                      x={activeFloorId === 'FF' ? 240 : 420}
                      y="165"
                      width={activeFloorId === 'FF' ? 520 : 160}
                      height="50"
                      rx="8"
                    />
                    {activeFloorId !== 'TF' && (
                      <rect
                        x="240"
                        y={activeFloorId === 'SF' ? 200 : 165}
                        width="60"
                        height={activeFloorId === 'FF' ? 350 : 300}
                        rx="8"
                      />
                    )}
                    {activeFloorId === 'FF' && (
                      <rect x="700" y="165" width="60" height="350" rx="8" />
                    )}
                  </g>
                  <g stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 6" opacity="0.65">
                    <line x1="270" y1="340" x2="730" y2="340" />
                    <line x1="500" y1="190" x2="500" y2="340" />
                    {activeFloorId === 'FF' && (
                      <>
                        <line x1="270" y1="190" x2="730" y2="190" />
                        <line x1="270" y1="190" x2="270" y2="540" />
                        <line x1="730" y1="190" x2="730" y2="540" />
                      </>
                    )}
                  </g>
                </>
              )}

              {/* Architectural Rooms */}
              {floorRooms.map((room) => {
                const dept = room.deptId ? deptMap.get(room.deptId) : null;
                const isDest = destinationNodeId && room.nodeId === destinationNodeId;
                const isStart = startNodeId && room.nodeId === startNodeId;

                let fill = '#F8FAFC';
                let stroke = '#64748B';
                let badgeBg = '#475569';

                if (dept) {
                  fill = `${dept.color}18`;
                  stroke = dept.color;
                  badgeBg = dept.color;
                } else if (room.kind === 'lift') {
                  fill = '#ECFDF5';
                  stroke = '#08783E';
                  badgeBg = '#08783E';
                } else if (room.kind === 'staircase') {
                  fill = '#F0FDF4';
                  stroke = '#16A34A';
                  badgeBg = '#15803D';
                } else if (room.kind === 'restroom') {
                  fill = '#EFF6FF';
                  stroke = '#3B82F6';
                  badgeBg = '#2563EB';
                } else if (room.kind === 'reception') {
                  fill = '#EAF7EF';
                  stroke = '#08783E';
                  badgeBg = '#08783E';
                } else if (room.kind === 'facility') {
                  fill = '#F1F5F9';
                  stroke = '#475569';
                  badgeBg = '#334155';
                }

                const cx = room.x + room.w / 2;
                const cy = room.y + room.h / 2;
                const roomLabel = t(`map.rooms.${room.id}.label`, { defaultValue: room.label });
                const roomSublabel = room.sublabel
                  ? t(`map.rooms.${room.id}.sublabel`, { defaultValue: room.sublabel })
                  : '';

                return (
                  <g
                    key={room.id}
                    role={onRoomSelect && !adminMode ? 'button' : undefined}
                    tabIndex={onRoomSelect && !adminMode ? 0 : undefined}
                    aria-label={`${room.code} ${roomLabel}`}
                    onKeyDown={(e) => {
                      if (adminMode || !onRoomSelect) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onRoomSelect(room, dept);
                      }
                    }}
                    onClick={(e) => {
                      if (adminMode) return;
                      e.stopPropagation();
                      onRoomSelect?.(room, dept);
                    }}
                    className={onRoomSelect && !adminMode ? 'cursor-pointer focus:outline-none' : ''}
                  >
                    {isDest && (
                      <rect
                        x={room.x - 5}
                        y={room.y - 5}
                        width={room.w + 10}
                        height={room.h + 10}
                        rx="14"
                        fill="none"
                        stroke="#08783E"
                        strokeWidth="3"
                        strokeDasharray="6 4"
                      />
                    )}
                    <rect
                      x={room.x}
                      y={room.y}
                      width={room.w}
                      height={room.h}
                      rx="10"
                      fill={fill}
                      stroke={isDest ? '#08783E' : room.unverified ? '#D97706' : stroke}
                      strokeWidth={isDest || isStart ? '3' : '2'}
                      strokeDasharray={room.unverified && !isDest ? '5 3' : undefined}
                    />

                    {/* Doorway indicator */}
                    {room.door && (
                      <circle cx={room.door.x} cy={room.door.y} r="4.5" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
                    )}

                    {/* Room Code Badge + Label (compact horizontal for short rooms) */}
                    {room.h < 68 ? (
                      <g>
                        <rect
                          x={room.x + 8}
                          y={cy - 10}
                          width="38"
                          height="20"
                          rx="5"
                          fill={badgeBg}
                        />
                        <text
                          x={room.x + 27}
                          y={cy + 3.5}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="9.5"
                          fontWeight="800"
                        >
                          {room.code}
                        </text>
                        <text
                          x={room.x + 54}
                          y={cy + 3.5}
                          textAnchor="start"
                          fill="#142D21"
                          fontSize={room.w < 110 ? '8.5' : '9.5'}
                          fontWeight="700"
                        >
                          {roomLabel}
                        </text>
                      </g>
                    ) : (
                      <g>
                        <rect
                          x={cx - 24}
                          y={cy - (roomSublabel ? 28 : 22)}
                          width="48"
                          height="19"
                          rx="6"
                          fill={badgeBg}
                        />
                        <text
                          x={cx}
                          y={cy - (roomSublabel ? 15 : 9)}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10.5"
                          fontWeight="800"
                        >
                          {room.code}
                        </text>

                        <text
                          x={cx}
                          y={cy + (roomSublabel ? 4 : 11)}
                          textAnchor="middle"
                          fill="#142D21"
                          fontSize={room.w < 90 ? '9' : '10.5'}
                          fontWeight="700"
                        >
                          {roomLabel}
                        </text>

                        {roomSublabel && (
                          <text
                            x={cx}
                            y={cy + 19}
                            textAnchor="middle"
                            fill={room.unverified ? '#B45309' : '#64748B'}
                            fontSize="9"
                            fontWeight="600"
                          >
                            {roomSublabel}
                          </text>
                        )}
                      </g>
                    )}

                    {/* Site Verification Flag */}
                    {room.unverified && (
                      <g transform={`translate(${room.x + 12}, ${room.y + 12})`}>
                        <circle r="7" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
                        <text x="0" y="3" textAnchor="middle" fill="#B45309" fontSize="9" fontWeight="800">
                          ?
                        </text>
                      </g>
                    )}

                    {/* Status dot if department is delayed/closed */}
                    {dept && dept.status !== 'available' && (
                      <circle
                        cx={room.x + room.w - 12}
                        cy={room.y + 12}
                        r="6"
                        fill={dept.status === 'delayed' ? '#F59E0B' : '#DC2626'}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                );
              })}

              {/* Highlighted Navigation Route for Active Floor (One-Shot Reveal Animation) */}
              <g key={routeRevealKey}>
                {activeFloorRouteSegments.map((seg, idx) => {
                  if (seg.nodes.length < 2) return null;
                  const pointsStr = seg.nodes.map((n) => `${n.x},${n.y}`).join(' ');
                  return (
                    <g key={`route-seg-${idx}`}>
                      <polyline
                        points={pointsStr}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="route-reveal-once"
                      />
                      <polyline
                        points={pointsStr}
                        fill="none"
                        stroke="#08783E"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        markerMid="url(#routeArrow)"
                        className="route-reveal-once"
                      />
                    </g>
                  );
                })}
              </g>

              {/* Active Step Highlight Segment */}
              {activeStep && activeStep.floorId === activeFloorId && activeStep.fromNodeId && activeStep.toNodeId && (() => {
                const n1 = nodeMap.get(activeStep.fromNodeId);
                const n2 = nodeMap.get(activeStep.toNodeId);
                if (!n1 || !n2 || n1.id === n2.id) return null;
                return (
                  <line
                    x1={n1.x}
                    y1={n1.y}
                    x2={n2.x}
                    y2={n2.y}
                    stroke="#FACC15"
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.95"
                  />
                );
              })()}

              {/* Lift / Stair Floor Transition Callout */}
              {floorTransitionBadge && (
                <g transform={`translate(${floorTransitionBadge.x}, ${floorTransitionBadge.y - 34})`}>
                  <rect x="-28" y="-12" width="56" height="20" rx="10" fill="#064E2B" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text x="0" y="2" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800">
                    {floorTransitionBadge.label}
                  </text>
                </g>
              )}

              {/* Start Marker ("You are here" pin) */}
              {startNode && startNode.floorId === activeFloorId && (
                <g transform={`translate(${startNode.x}, ${startNode.y})`}>
                  <circle r="10" fill="#08783E" stroke="#FFFFFF" strokeWidth="3" />
                  <rect x="-48" y="-31" width="96" height="18" rx="6" fill="#064E2B" stroke="#FFFFFF" strokeWidth="1" />
                  <text x="0" y="-19" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800">
                    {t('map.youAreHere')}
                  </text>
                </g>
              )}

              {/* Destination Pin (Static, crisp) */}
              {destNode && destNode.floorId === activeFloorId && (
                <g transform={`translate(${destNode.x}, ${destNode.y})`}>
                  <path
                    d="M0 -24 C-9 -24 -15 -17 -15 -9 C-15 2 0 14 0 14 C0 14 15 2 15 -9 C15 -17 9 -24 0 -24 Z"
                    fill="#DC2626"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <circle cx="0" cy="-10" r="4.5" fill="#FFFFFF" />
                </g>
              )}

              {/* Admin Graph Overlay (Nodes & Edges) */}
              {(adminMode || showGraphOverlay) && (
                <g>
                  {floorEdges.map((edge) => {
                    const a = nodeMap.get(edge.from);
                    const b = nodeMap.get(edge.to);
                    if (!a || !b) return null;
                    return (
                      <line
                        key={edge.id}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={edge.available === false ? '#DC2626' : '#0EA5E9'}
                        strokeWidth={edge.available === false ? '3' : '2'}
                        strokeDasharray={edge.available === false ? '5 4' : undefined}
                        opacity="0.75"
                      />
                    );
                  })}
                  {floorNodes.map((node) => {
                    const isSelected = selectedNodeId === node.id;
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onNodeClick?.(node);
                        }}
                        className="cursor-pointer"
                      >
                        <circle
                          r={isSelected ? 10 : 7}
                          fill={
                            node.available === false
                              ? '#DC2626'
                              : isSelected
                              ? '#F59E0B'
                              : node.type === 'junction'
                              ? '#0284C7'
                              : '#08783E'
                          }
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        {isSelected && (
                          <text
                            x="0"
                            y="-13"
                            textAnchor="middle"
                            fill="#0F172A"
                            fontSize="9"
                            fontWeight="800"
                          >
                            {node.id}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Floor Watermark */}
              <text
                x="62"
                y="74"
                fill="#94A3B8"
                fontSize="13"
                fontWeight="800"
                letterSpacing="1"
              >
                {getLocalizedName(currentFloor, lang).toUpperCase()}
              </text>
            </svg>
          </TransformComponent>
        </TransformWrapper>
      </div>

      {/* Collapsible Legend Overlay */}
      {showLegend && (
        <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:w-80 z-20 bg-white/95 backdrop-blur-md rounded-xl border border-slate-200 shadow-lg p-3 text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-[#142D21]">{t('map.legend')}</span>
            <button
              type="button"
              onClick={() => setShowLegend(false)}
              className="text-slate-400 hover:text-slate-700 font-semibold cursor-pointer"
            >
              {t('nav.close')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(data?.departments || []).map((d) => (
              <div key={d.id} className="flex items-center gap-1.5 truncate">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: d.color }}
                />
                <span className="truncate text-slate-700">
                  {d.number}. {getLocalizedName(d, lang)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center flex-wrap gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Navigation className="w-3 h-3 text-[#08783E]" /> {t('map.route')}
            </span>
            <span className="inline-flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-[#08783E]" /> {t('map.liftStairs')}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-100 border border-amber-600 text-[9px] flex items-center justify-center">?</span>
              {t('map.verifyOnSite')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
