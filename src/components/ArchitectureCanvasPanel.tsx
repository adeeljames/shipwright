import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  Database,
  Download,
  ExternalLink,
  Globe,
  Maximize2,
  RotateCcw,
  Server,
  Shield,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ArchitectureEdge,
  ArchitectureLayer,
  ArchitectureNode,
  ProductionBundle,
} from '../types/shipwright.ts';

interface ArchitectureCanvasPanelProps {
  bundle: ProductionBundle;
}

const NODE_WIDTH = 224;
const NODE_HEIGHT = 104;

const LAYER_META: Record<
  ArchitectureLayer,
  {
    label: string;
    color: string;
    softBg: string;
    borderTint: string;
    icon: typeof Globe;
  }
> = {
  edge: {
    label: 'Edge & Ingress',
    color: '#0284C7',
    softBg: 'rgba(224, 242, 254, 0.90)',
    borderTint: 'rgba(2, 132, 199, 0.32)',
    icon: Globe,
  },
  compute: {
    label: 'Compute & Runtime',
    color: '#2563EB',
    softBg: 'rgba(219, 234, 254, 0.90)',
    borderTint: 'rgba(37, 99, 235, 0.32)',
    icon: Server,
  },
  ai_ml: {
    label: 'AI / ML Layer',
    color: '#7C3AED',
    softBg: 'rgba(237, 233, 254, 0.90)',
    borderTint: 'rgba(124, 58, 237, 0.32)',
    icon: Bot,
  },
  data: {
    label: 'Data & Storage',
    color: '#059669',
    softBg: 'rgba(209, 250, 229, 0.90)',
    borderTint: 'rgba(5, 150, 105, 0.32)',
    icon: Database,
  },
  security_ops: {
    label: 'Security & Ops',
    color: '#D97706',
    softBg: 'rgba(254, 243, 199, 0.90)',
    borderTint: 'rgba(217, 119, 6, 0.32)',
    icon: Shield,
  },
};

function ensureCleanLayout(rawNodes: ArchitectureNode[]): ArchitectureNode[] {
  if (rawNodes.length === 0) return [];
  // Verify minimum spacing; if any pair is too close, re-flow into clean 4-column grid
  let hasOverlap = false;
  for (let i = 0; i < rawNodes.length; i++) {
    for (let j = i + 1; j < rawNodes.length; j++) {
      const dx = Math.abs(rawNodes[i].x - rawNodes[j].x);
      const dy = Math.abs(rawNodes[i].y - rawNodes[j].y);
      if (dx < NODE_WIDTH + 90 && dy < NODE_HEIGHT + 36) {
        hasOverlap = true;
        break;
      }
    }
    if (hasOverlap) break;
  }

  if (!hasOverlap) return rawNodes;

  const colOrder: Array<ArchitectureNode[]> = [[], [], [], []];
  for (const node of rawNodes) {
    if (node.layer === 'edge') colOrder[0].push(node);
    else if (node.layer === 'compute') colOrder[1].push(node);
    else if (node.layer === 'ai_ml') colOrder[2].unshift(node);
    else if (node.layer === 'data') colOrder[2].push(node);
    else colOrder[3].push(node);
  }
  const activeCols = colOrder.filter((c) => c.length > 0);
  const maxRows = Math.max(1, ...activeCols.map((c) => c.length));
  const totalH = maxRows * NODE_HEIGHT + (maxRows - 1) * 72;

  const result: ArchitectureNode[] = [];
  activeCols.forEach((col, cIdx) => {
    const colH = col.length * NODE_HEIGHT + (col.length - 1) * 72;
    const startY = 60 + Math.round((totalH - colH) / 2);
    const x = 60 + cIdx * (NODE_WIDTH + 165);
    col.forEach((node, rIdx) => {
      result.push({
        ...node,
        x,
        y: startY + rIdx * (NODE_HEIGHT + 72),
      });
    });
  });
  return result;
}

interface ComputedEdge {
  edge: ArchitectureEdge;
  d: string;
  labelX: number;
  labelY: number;
  labelWidth: number;
  text: string;
}

function computeRoutedEdges(
  edges: ArchitectureEdge[],
  nodes: ArchitectureNode[]
): ComputedEdge[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const rawRouted: ComputedEdge[] = [];

  for (const edge of edges) {
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) continue;

    const fromCenterX = from.x + NODE_WIDTH / 2;
    const fromCenterY = from.y + NODE_HEIGHT / 2;
    const toCenterX = to.x + NODE_WIDTH / 2;
    const toCenterY = to.y + NODE_HEIGHT / 2;
    const dx = toCenterX - fromCenterX;
    const dy = toCenterY - fromCenterY;

    let sx: number;
    let sy: number;
    let ex: number;
    let ey: number;
    let c1x: number;
    let c1y: number;
    let c2x: number;
    let c2y: number;

    if (Math.abs(dx) >= Math.abs(dy) * 0.65) {
      if (dx >= 0) {
        sx = from.x + NODE_WIDTH;
        ex = to.x;
      } else {
        sx = from.x;
        ex = to.x + NODE_WIDTH;
      }
      sy = fromCenterY;
      ey = toCenterY;

      // Check if an intermediate node sits in the direct path horizontally
      const spansMultipleCols = Math.abs(dx) > NODE_WIDTH + 220;
      const blockedByIntermediate =
        spansMultipleCols &&
        nodes.some(
          (n) =>
            n.id !== from.id &&
            n.id !== to.id &&
            n.x + NODE_WIDTH > Math.min(sx, ex) &&
            n.x < Math.max(sx, ex) &&
            Math.abs(n.y + NODE_HEIGHT / 2 - (sy + ey) / 2) < NODE_HEIGHT
        );

      const offset = Math.max(52, Math.abs(ex - sx) * 0.42);
      c1x = dx >= 0 ? sx + offset : sx - offset;
      c2x = dx >= 0 ? ex - offset : ex + offset;

      if (blockedByIntermediate) {
        const arcOffset = sy <= 260 ? -135 : 135;
        c1y = sy + arcOffset;
        c2y = ey + arcOffset;
      } else {
        c1y = sy;
        c2y = ey;
      }
    } else {
      sx = fromCenterX;
      ex = toCenterX;
      if (dy >= 0) {
        sy = from.y + NODE_HEIGHT;
        ey = to.y;
      } else {
        sy = from.y;
        ey = to.y + NODE_HEIGHT;
      }
      const spansMultipleRows = Math.abs(dy) > NODE_HEIGHT + 130;
      const blockedVertically =
        spansMultipleRows &&
        nodes.some(
          (n) =>
            n.id !== from.id &&
            n.id !== to.id &&
            n.y + NODE_HEIGHT > Math.min(sy, ey) &&
            n.y < Math.max(sy, ey) &&
            Math.abs(n.x + NODE_WIDTH / 2 - (sx + ex) / 2) < NODE_WIDTH
        );

      const offset = Math.max(40, Math.abs(ey - sy) * 0.45);
      if (blockedVertically) {
        const sideOffset = sx <= 300 ? -150 : 150;
        c1x = sx + sideOffset;
        c2x = ex + sideOffset;
      } else {
        c1x = sx;
        c2x = ex;
      }
      c1y = dy >= 0 ? sy + offset : sy - offset;
      c2y = dy >= 0 ? ey - offset : ey + offset;
    }

    // Exact cubic Bezier midpoint at t = 0.5
    const midX = 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex;
    const midY = 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ey;
    const text = edge.protocol || edge.label;
    const labelWidth = Math.min(148, Math.max(76, text.length * 6.4 + 18));

    rawRouted.push({
      edge,
      d: `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`,
      labelX: midX,
      labelY: midY,
      labelWidth,
      text,
    });
  }

  // De-conflict label positions against all nodes and previously placed labels
  const placedLabels: Array<{ x: number; y: number; w: number; h: number }> = [];
  const LABEL_H = 22;

  const overlapsRect = (
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ) =>
    Math.abs(ax - bx) < (aw + bw) / 2 + 8 &&
    Math.abs(ay - by) < (ah + bh) / 2 + 6;

  return rawRouted.map((item) => {
    let lx = item.labelX;
    let ly = item.labelY;

    const shifts = [0, -26, 26, -52, 52, -78, 78];
    for (const dyShift of shifts) {
      const candidateY = item.labelY + dyShift;
      const hitsNode = nodes.some((n) =>
        overlapsRect(
          lx,
          candidateY,
          item.labelWidth,
          LABEL_H,
          n.x + NODE_WIDTH / 2,
          n.y + NODE_HEIGHT / 2,
          NODE_WIDTH,
          NODE_HEIGHT
        )
      );
      const hitsLabel = placedLabels.some((pl) =>
        overlapsRect(lx, candidateY, item.labelWidth, LABEL_H, pl.x, pl.y, pl.w, pl.h)
      );
      if (!hitsNode && !hitsLabel) {
        ly = candidateY;
        break;
      }
    }

    placedLabels.push({ x: lx, y: ly, w: item.labelWidth, h: LABEL_H });
    return { ...item, labelX: lx, labelY: ly };
  });
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function ArchitectureCanvasPanel({
  bundle,
}: ArchitectureCanvasPanelProps) {
  const { architecture, cloudPlatform } = bundle;
  const cleanInitialNodes = useMemo(
    () => ensureCleanLayout(architecture.nodes),
    [architecture.nodes]
  );

  const [nodes, setNodes] = useState<ArchitectureNode[]>(cleanInitialNodes);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    cleanInitialNodes[0]?.id ?? ''
  );
  const [zoom, setZoom] = useState(0.8);
  const [pan, setPan] = useState({ x: 32, y: 40 });
  const [draggingNode, setDraggingNode] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [panning, setPanning] = useState<{
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);
  const [showResearch, setShowResearch] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<ArchitectureNode[]>(nodes);
  nodesRef.current = nodes;

  const fitNodesToViewport = useCallback((targetNodes: ArchitectureNode[]) => {
    if (!canvasRef.current || targetNodes.length === 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;

    const minX = Math.min(...targetNodes.map((n) => n.x));
    const minY = Math.min(...targetNodes.map((n) => n.y));
    const maxX = Math.max(...targetNodes.map((n) => n.x + NODE_WIDTH));
    const maxY = Math.max(...targetNodes.map((n) => n.y + NODE_HEIGHT));

    const padX = 90;
    const padY = 110;
    const contentW = Math.max(360, maxX - minX + padX);
    const contentH = Math.max(260, maxY - minY + padY);

    const nextZoom = Math.min(
      1.05,
      Math.max(0.32, Math.min(rect.width / contentW, rect.height / contentH))
    );
    const roundedZoom = Number(nextZoom.toFixed(2));
    setZoom(roundedZoom);
    setPan({
      x: Math.round(
        (rect.width - (maxX - minX) * roundedZoom) / 2 - minX * roundedZoom
      ),
      y: Math.round(
        (rect.height - (maxY - minY) * roundedZoom) / 2 -
          minY * roundedZoom +
          14
      ),
    });
  }, []);

  useEffect(() => {
    setNodes(cleanInitialNodes);
    setSelectedNodeId(cleanInitialNodes[0]?.id ?? '');
    const raf = requestAnimationFrame(() =>
      fitNodesToViewport(cleanInitialNodes)
    );
    return () => cancelAnimationFrame(raf);
  }, [cleanInitialNodes, fitNodesToViewport]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let prevW = el.clientWidth;
    let prevH = el.clientHeight;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      if (w !== prevW || h !== prevH) {
        prevW = w;
        prevH = h;
        fitNodesToViewport(nodesRef.current);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitNodesToViewport]);

  const selectedNode =
    nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;

  const routedEdges = useMemo(
    () => computeRoutedEdges(architecture.edges, nodes),
    [architecture.edges, nodes]
  );

  const handleResetLayout = () => {
    setNodes(cleanInitialNodes);
    requestAnimationFrame(() => fitNodesToViewport(cleanInitialNodes));
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startClientX) / zoom;
      const dy = (e.clientY - draggingNode.startClientY) / zoom;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === draggingNode.id
            ? {
                ...n,
                x: Math.round(draggingNode.origX + dx),
                y: Math.round(draggingNode.origY + dy),
              }
            : n
        )
      );
      return;
    }
    if (panning) {
      setPan({
        x: panning.origPanX + (e.clientX - panning.startClientX),
        y: panning.origPanY + (e.clientY - panning.startClientY),
      });
    }
  };

  const handlePointerUp = () => {
    setDraggingNode(null);
    setPanning(null);
  };

  const handleExportSvg = () => {
    const minX = Math.min(...nodes.map((n) => n.x)) - 50;
    const minY = Math.min(...nodes.map((n) => n.y)) - 50;
    const maxX = Math.max(...nodes.map((n) => n.x + NODE_WIDTH)) + 50;
    const maxY = Math.max(...nodes.map((n) => n.y + NODE_HEIGHT)) + 50;
    const width = Math.max(900, maxX - minX);
    const height = Math.max(540, maxY - minY);

    const edgesSvg = routedEdges
      .map(
        (re) =>
          `<path d="${re.d}" fill="none" stroke="#94A3B8" stroke-width="1.75" marker-end="url(#arrow)" />`
      )
      .join('\n');

    const nodesSvg = nodes
      .map((node) => {
        const meta = LAYER_META[node.layer] ?? LAYER_META.compute;
        return `
          <g transform="translate(${node.x}, ${node.y})">
            <rect width="${NODE_WIDTH}" height="${NODE_HEIGHT}" rx="16" fill="#FFFFFF" stroke="${meta.color}" stroke-opacity="0.45" stroke-width="1.5" />
            <text x="14" y="24" fill="${meta.color}" font-family="sans-serif" font-size="10" font-weight="700">${escapeXml(meta.label)}</text>
            <text x="14" y="48" fill="#0F172A" font-family="sans-serif" font-size="13" font-weight="700">${escapeXml(node.label)}</text>
            <text x="14" y="68" fill="#475569" font-family="monospace" font-size="11">${escapeXml(node.service)}</text>
            <text x="14" y="86" fill="#64748B" font-family="sans-serif" font-size="10">${escapeXml(node.tier)}</text>
          </g>
        `;
      })
      .join('\n');

    const labelsSvg = routedEdges
      .map(
        (re) => `
          <g transform="translate(${re.labelX}, ${re.labelY})">
            <rect x="${-re.labelWidth / 2}" y="-11" width="${re.labelWidth}" height="22" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
            <text text-anchor="middle" dy="3.5" fill="#334155" font-family="monospace" font-size="10">${escapeXml(re.text)}</text>
          </g>
        `
      )
      .join('\n');

    const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#F4F7FC" />
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
    </marker>
  </defs>
  ${edgesSvg}
  ${nodesSvg}
  ${labelsSvg}
</svg>`;

    const blob = new Blob([svgDoc], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bundle.cloudPlatform.toLowerCase().replace(/\s+/g, '-')}-architecture.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200/80 bg-white/70 backdrop-blur-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {architecture.title}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 max-w-2xl leading-relaxed">
            {architecture.summary}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-white border border-slate-200 rounded-2xl shadow-xs">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))
              }
              aria-label="Zoom out"
              className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-slate-700 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))
              }
              aria-label="Zoom in"
              className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => fitNodesToViewport(nodes)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-2xl text-slate-700 hover:text-slate-900 hover:border-slate-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all shadow-xs"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Fit All Nodes</span>
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-2xl text-slate-700 hover:text-slate-900 hover:border-slate-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleExportSvg}
            className="px-3.5 py-2 text-xs font-semibold bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white rounded-2xl hover:brightness-105 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all shadow-md shadow-blue-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Quick Node Switcher (< xl) */}
      <div className="xl:hidden px-4 py-2 border-b border-slate-200/80 bg-white/70 flex items-center gap-1.5 overflow-x-auto">
        {nodes.map((node) => {
          const isSelected = selectedNode?.id === node.id;
          const meta = LAYER_META[node.layer] ?? LAYER_META.compute;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedNodeId(node.id)}
              style={
                isSelected
                  ? {
                      borderColor: meta.color,
                      backgroundColor: meta.softBg,
                      color: '#0F172A',
                    }
                  : undefined
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-all ${
                isSelected
                  ? 'shadow-xs'
                  : 'bg-white/75 border-slate-200 text-slate-600'
              }`}
            >
              {node.label}
            </button>
          );
        })}
      </div>

      {/* Main Canvas + Inspector Grid */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 min-h-0">
        {/* Interactive Node-Edge Canvas */}
        <div
          ref={canvasRef}
          onPointerDown={(e) => {
            if (
              e.target === e.currentTarget ||
              (e.target as HTMLElement).dataset.canvasBg === 'true'
            ) {
              setPanning({
                startClientX: e.clientX,
                startClientY: e.clientY,
                origPanX: pan.x,
                origPanY: pan.y,
              });
            }
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              const delta = e.deltaY > 0 ? -0.06 : 0.06;
              setZoom((z) =>
                Math.min(1.6, Math.max(0.3, Number((z + delta).toFixed(2))))
              );
            }
          }}
          className="xl:col-span-8 2xl:col-span-9 relative overflow-hidden workbench-grid-bg min-h-[460px] sm:min-h-[560px] select-none touch-none cursor-grab active:cursor-grabbing"
        >
          {/* Layer Legend */}
          <div className="absolute top-3 left-3 right-3 sm:right-auto z-30 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 rounded-2xl glass-panel text-[11px] font-medium text-slate-700 pointer-events-none">
            {(Object.keys(LAYER_META) as ArchitectureLayer[]).map((layer) => (
              <span key={layer} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: LAYER_META[layer].color }}
                />
                <span>{LAYER_META[layer].label}</span>
              </span>
            ))}
          </div>

          {/* Transformed World Layer */}
          <div
            data-canvas-bg="true"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
            className="absolute inset-0"
          >
            {/* Layer 1 (z-0): SVG Edge Paths with Smooth Animated Connection Flows */}
            <svg
              data-canvas-bg="true"
              className="overflow-visible pointer-events-none relative z-0"
              width="2000"
              height="1200"
            >
              <defs>
                <linearGradient
                  id="shipwright-edge-grad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
                <marker
                  id="shipwright-arrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
                </marker>
                <marker
                  id="shipwright-arrow-muted"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#94A3B8" />
                </marker>
              </defs>

              {routedEdges.map((re) => {
                const isHighlighted =
                  selectedNode?.id === re.edge.from ||
                  selectedNode?.id === re.edge.to;

                return (
                  <g key={re.edge.id}>
                    <path
                      d={re.d}
                      fill="none"
                      stroke={
                        isHighlighted
                          ? 'url(#shipwright-edge-grad)'
                          : 'rgba(100, 116, 139, 0.35)'
                      }
                      strokeWidth={isHighlighted ? 2.5 : 1.75}
                      markerEnd={
                        isHighlighted
                          ? 'url(#shipwright-arrow)'
                          : 'url(#shipwright-arrow-muted)'
                      }
                    />
                    <path
                      d={re.d}
                      fill="none"
                      stroke={isHighlighted ? '#0EA5E9' : '#7C3AED'}
                      strokeOpacity={isHighlighted ? 0.9 : 0.4}
                      strokeWidth={isHighlighted ? 2.5 : 1.75}
                      className={
                        isHighlighted
                          ? 'edge-flow-stream-active'
                          : 'edge-flow-stream'
                      }
                    />
                  </g>
                );
              })}
            </svg>

            {/* Layer 2 (z-10): Interactive Bubble-Glass Service Nodes */}
            {nodes.map((node) => {
              const meta = LAYER_META[node.layer] ?? LAYER_META.compute;
              const Icon = meta.icon;
              const isSelected = selectedNode?.id === node.id;

              return (
                <div
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNodeId(node.id);
                    }
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                    setDraggingNode({
                      id: node.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: node.x,
                      origY: node.y,
                    });
                  }}
                  style={{
                    transform: `translate(${node.x}px, ${node.y}px)`,
                    width: `${NODE_WIDTH}px`,
                    minHeight: `${NODE_HEIGHT}px`,
                    background: isSelected ? meta.softBg : 'rgba(255, 255, 255, 0.88)',
                    borderColor: isSelected ? meta.color : meta.borderTint,
                    boxShadow: isSelected
                      ? `0 16px 34px -12px ${meta.color}45, inset 0 1px 0 rgba(255,255,255,0.95)`
                      : '0 10px 26px -12px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255,255,255,0.95)',
                  }}
                  className="absolute top-0 left-0 z-10 rounded-2xl p-3.5 border-[1.5px] backdrop-blur-xl transition-colors cursor-move select-none touch-none"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: meta.color }}
                      />
                      <span
                        className="text-[10px] font-bold truncate"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </div>
                  </div>

                  <div className="text-[13px] font-bold text-slate-900 leading-snug truncate">
                    {node.label}
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 truncate mt-0.5">
                    {node.service}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate mt-1">
                    {node.tier}
                  </div>
                </div>
              );
            })}

            {/* Layer 3 (z-20): De-conflicted Protocol Labels NEVER Hidden Behind Nodes */}
            {routedEdges.map((re) => {
              const isHighlighted =
                selectedNode?.id === re.edge.from ||
                selectedNode?.id === re.edge.to;
              return (
                <div
                  key={`lbl-${re.edge.id}`}
                  style={{
                    transform: `translate(${re.labelX}px, ${re.labelY}px) translate(-50%, -50%)`,
                    maxWidth: `${re.labelWidth}px`,
                  }}
                  className={`absolute top-0 left-0 z-20 pointer-events-none px-2.5 py-1 rounded-lg text-[10px] font-mono font-medium truncate border shadow-xs backdrop-blur-md transition-colors ${
                    isHighlighted
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-white/92 text-slate-700 border-slate-200/90'
                  }`}
                >
                  {re.text}
                </div>
              );
            })}
          </div>

          <div className="hidden sm:block absolute bottom-3 left-3 z-30 px-3.5 py-1.5 rounded-2xl glass-panel text-[11px] text-slate-600 pointer-events-none">
            Drag nodes to rearrange · Drag background to pan · Click any node to
            inspect
          </div>
        </div>

        {/* Right Inspector & Grounded Sources */}
        <aside className="xl:col-span-4 2xl:col-span-3 border-t xl:border-t-0 xl:border-l border-slate-200/80 bg-white/65 backdrop-blur-xl flex flex-col overflow-y-auto">
          {selectedNode && (
            <div className="p-5 border-b border-slate-200/75 space-y-4">
              <div>
                <div
                  className="text-[11px] font-bold"
                  style={{
                    color:
                      LAYER_META[selectedNode.layer]?.color ?? '#2563EB',
                  }}
                >
                  {LAYER_META[selectedNode.layer]?.label ?? 'Cloud Service'} ·{' '}
                  {cloudPlatform}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {selectedNode.label}
                </h3>
                <div className="text-xs font-mono text-slate-600 mt-0.5">
                  {selectedNode.service}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-slate-500 mb-1">Recommended Tier</div>
                  <div className="text-slate-900 font-mono font-medium">
                    {selectedNode.tier}
                  </div>
                </div>

                <div>
                  <div className="text-slate-500 mb-1">Architectural Role</div>
                  <p className="text-slate-700 leading-relaxed">
                    {selectedNode.description}
                  </p>
                </div>

                <div>
                  <div className="text-slate-500 mb-1">
                    Security &amp; Network Boundary
                  </div>
                  <p className="text-emerald-700 font-medium leading-relaxed">
                    {selectedNode.securityNote}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Web Search Grounding Citations */}
          <div className="p-5 space-y-3 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-blue-600" />
                <h4 className="text-xs font-bold text-slate-900">
                  Web-Grounded Architecture Sources
                </h4>
              </div>
              {architecture.researchSummary && (
                <button
                  type="button"
                  onClick={() => setShowResearch((prev) => !prev)}
                  className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  {showResearch ? 'Hide Notes' : 'Read Notes'}
                </button>
              )}
            </div>

            {showResearch && architecture.researchSummary && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed max-h-56 overflow-y-auto whitespace-pre-wrap">
                {architecture.researchSummary}
              </div>
            )}

            {architecture.sources.length > 0 ? (
              <ul className="space-y-2">
                {architecture.sources.map((src) => (
                  <li key={src.uri}>
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-3 rounded-2xl bg-white/80 border border-slate-200/90 hover:border-blue-400 hover:bg-white transition-all group shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-700 line-clamp-2 leading-snug">
                          {src.title}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-blue-600 shrink-0 mt-0.5" />
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate mt-1">
                        {src.uri}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                Architecture topology synthesized using {cloudPlatform}{' '}
                reference patterns for {bundle.projectType} workloads.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
