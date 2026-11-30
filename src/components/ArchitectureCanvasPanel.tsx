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
    icon: typeof Globe;
  }
> = {
  edge: {
    label: 'Edge & Ingress',
    color: '#0284C7',
    softBg: '#F0F9FF',
    icon: Globe,
  },
  compute: {
    label: 'Compute & Runtime',
    color: '#2563EB',
    softBg: '#EFF6FF',
    icon: Server,
  },
  ai_ml: {
    label: 'AI / ML Layer',
    color: '#7C3AED',
    softBg: '#F5F3FF',
    icon: Bot,
  },
  data: {
    label: 'Data & Storage',
    color: '#059669',
    softBg: '#ECFDF5',
    icon: Database,
  },
  security_ops: {
    label: 'Security & Ops',
    color: '#D97706',
    softBg: '#FFFBEB',
    icon: Shield,
  },
};

function ensureCleanLayout(rawNodes: ArchitectureNode[]): ArchitectureNode[] {
  if (rawNodes.length === 0) return [];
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
    const lx = item.labelX;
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
        overlapsRect(
          lx,
          candidateY,
          item.labelWidth,
          LABEL_H,
          pl.x,
          pl.y,
          pl.w,
          pl.h
        )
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
            <rect width="${NODE_WIDTH}" height="${NODE_HEIGHT}" rx="4" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5" />
            <text x="14" y="24" fill="${meta.color}" font-family="sans-serif" font-size="10" font-weight="700">${escapeXml(meta.label)}</text>
            <text x="14" y="48" fill="#0A0A0A" font-family="sans-serif" font-size="13" font-weight="700">${escapeXml(node.label)}</text>
            <text x="14" y="68" fill="#52525B" font-family="monospace" font-size="11">${escapeXml(node.service)}</text>
            <text x="14" y="86" fill="#71717A" font-family="sans-serif" font-size="10">${escapeXml(node.tier)}</text>
          </g>
        `;
      })
      .join('\n');

    const labelsSvg = routedEdges
      .map(
        (re) => `
          <g transform="translate(${re.labelX}, ${re.labelY})">
            <rect x="${-re.labelWidth / 2}" y="-11" width="${re.labelWidth}" height="22" rx="2" fill="#FFFFFF" stroke="#E5E7EB" />
            <text text-anchor="middle" dy="3.5" fill="#0A0A0A" font-family="monospace" font-size="10">${escapeXml(re.text)}</text>
          </g>
        `
      )
      .join('\n');

    const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#FAFAFA" />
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
    <div className="flex flex-col flex-1 min-h-0 bg-white">
      {/* Header Toolbar */}
      <div className="px-5 sm:px-8 py-5 border-b border-[#EAEAEA] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-editorial text-xl sm:text-2xl font-normal text-[#0A0A0A]">
            {architecture.title}
          </h2>
          <p className="text-xs text-[#52525B] mt-1 max-w-2xl leading-relaxed">
            {architecture.summary}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#FAFAFA] border border-[#E5E7EB] rounded-[2px]">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))
              }
              aria-label="Zoom out"
              className="p-2 text-[#52525B] hover:text-[#0A0A0A] cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-[#0A0A0A] tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))
              }
              aria-label="Zoom in"
              className="p-2 text-[#52525B] hover:text-[#0A0A0A] cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => fitNodesToViewport(nodes)}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E5E7EB] rounded-[2px] text-[#0A0A0A] hover:border-[#0A0A0A] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Fit All Nodes</span>
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E5E7EB] rounded-[2px] text-[#0A0A0A] hover:border-[#0A0A0A] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleExportSvg}
            className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-[0.06em] bg-[#0A0A0A] text-white rounded-[2px] hover:bg-[#2563EB] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Quick Node Switcher (< xl) */}
      <div className="xl:hidden px-5 py-2.5 border-b border-[#EAEAEA] bg-[#FAFAFA] flex items-center gap-2 overflow-x-auto">
        {nodes.map((node) => {
          const isSelected = selectedNode?.id === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedNodeId(node.id)}
              className={`px-3 py-1.5 rounded-[2px] text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                isSelected
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'bg-white border-[#E5E7EB] text-[#52525B]'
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
          className="xl:col-span-8 2xl:col-span-9 relative overflow-hidden workbench-grid-bg min-h-[480px] sm:min-h-[580px] select-none touch-none cursor-grab active:cursor-grabbing"
        >
          {/* Layer Legend */}
          <div className="absolute top-3 left-3 right-3 sm:right-auto z-30 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 rounded-[2px] bg-white border border-[#EAEAEA] text-[11px] font-medium text-[#52525B] pointer-events-none">
            {(Object.keys(LAYER_META) as ArchitectureLayer[]).map((layer) => (
              <span key={layer} className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-[1px]"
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
            {/* Layer 1 (z-0): SVG Edge Paths */}
            <svg
              data-canvas-bg="true"
              className="overflow-visible pointer-events-none relative z-0"
              width="2000"
              height="1200"
            >
              <defs>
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
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#71717A" />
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
                      stroke={isHighlighted ? '#2563EB' : '#D4D4D8'}
                      strokeWidth={isHighlighted ? 2.25 : 1.5}
                      markerEnd={
                        isHighlighted
                          ? 'url(#shipwright-arrow)'
                          : 'url(#shipwright-arrow-muted)'
                      }
                    />
                    <path
                      d={re.d}
                      fill="none"
                      stroke={isHighlighted ? '#60A5FA' : '#94A3B8'}
                      strokeOpacity={isHighlighted ? 0.9 : 0.45}
                      strokeWidth={isHighlighted ? 2.25 : 1.5}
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

            {/* Layer 2 (z-10): Crisp Architectural Service Nodes */}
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
                    backgroundColor: isSelected ? meta.softBg : '#FFFFFF',
                    borderColor: isSelected ? '#0A0A0A' : '#E5E7EB',
                  }}
                  className="absolute top-0 left-0 z-10 rounded-[4px] p-3.5 border shadow-sm transition-colors cursor-move select-none touch-none"
                >
                  <div className="flex items-center gap-1.5 mb-1.5 min-w-0">
                    <Icon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: meta.color }}
                    />
                    <span
                      className="text-[10px] font-mono uppercase tracking-[0.04em] font-semibold truncate"
                      style={{ color: meta.color }}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <div className="text-[13px] font-semibold text-[#0A0A0A] leading-snug truncate">
                    {node.label}
                  </div>
                  <div className="text-[11px] font-mono text-[#52525B] truncate mt-0.5">
                    {node.service}
                  </div>
                  <div className="text-[10px] text-[#71717A] truncate mt-1">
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
                  className={`absolute top-0 left-0 z-20 pointer-events-none px-2 py-0.5 rounded-[2px] text-[10px] font-mono font-medium truncate border transition-colors ${
                    isHighlighted
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : 'bg-white text-[#3F3F46] border-[#E5E7EB]'
                  }`}
                >
                  {re.text}
                </div>
              );
            })}
          </div>

          <div className="hidden sm:block absolute bottom-3 left-3 z-30 px-3 py-1.5 rounded-[2px] bg-white border border-[#EAEAEA] text-[11px] text-[#71717A] pointer-events-none">
            Drag nodes to rearrange · Drag background to pan · Click any node to
            inspect
          </div>
        </div>

        {/* Right Inspector & Grounded Sources */}
        <aside className="xl:col-span-4 2xl:col-span-3 border-t xl:border-t-0 xl:border-l border-[#EAEAEA] bg-white flex flex-col overflow-y-auto">
          {selectedNode && (
            <div className="p-6 border-b border-[#EAEAEA] space-y-4">
              <div>
                <div
                  className="text-[11px] font-mono uppercase tracking-[0.06em] font-semibold"
                  style={{
                    color:
                      LAYER_META[selectedNode.layer]?.color ?? '#2563EB',
                  }}
                >
                  {LAYER_META[selectedNode.layer]?.label ?? 'Cloud Service'} ·{' '}
                  {cloudPlatform}
                </div>
                <h3 className="font-editorial text-xl font-normal text-[#0A0A0A] mt-1">
                  {selectedNode.label}
                </h3>
                <div className="text-xs font-mono text-[#52525B] mt-0.5">
                  {selectedNode.service}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-[#71717A] mb-1">Recommended Tier</div>
                  <div className="text-[#0A0A0A] font-mono font-medium">
                    {selectedNode.tier}
                  </div>
                </div>

                <div>
                  <div className="text-[#71717A] mb-1">Architectural Role</div>
                  <p className="text-[#3F3F46] leading-relaxed">
                    {selectedNode.description}
                  </p>
                </div>

                <div>
                  <div className="text-[#71717A] mb-1">
                    Security &amp; Network Boundary
                  </div>
                  <p className="text-[#059669] font-medium leading-relaxed">
                    {selectedNode.securityNote}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Web Search Grounding Citations */}
          <div className="p-6 space-y-3 flex-1 bg-[#FAFAFA]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-[#2563EB]" />
                <h4 className="text-xs font-semibold text-[#0A0A0A]">
                  Web-Grounded Architecture Sources
                </h4>
              </div>
              {architecture.researchSummary && (
                <button
                  type="button"
                  onClick={() => setShowResearch((prev) => !prev)}
                  className="text-[11px] font-mono text-[#2563EB] hover:underline cursor-pointer"
                >
                  {showResearch ? 'Hide Notes' : 'Read Notes'}
                </button>
              )}
            </div>

            {showResearch && architecture.researchSummary && (
              <div className="p-3.5 bg-white border border-[#EAEAEA] text-xs text-[#3F3F46] leading-relaxed max-h-56 overflow-y-auto whitespace-pre-wrap">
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
                      className="block p-3 bg-white border border-[#EAEAEA] hover:border-[#0A0A0A] transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-[#0A0A0A] group-hover:text-[#2563EB] line-clamp-2 leading-snug">
                          {src.title}
                        </span>
                        <ExternalLink className="w-3 h-3 text-[#71717A] group-hover:text-[#0A0A0A] shrink-0 mt-0.5" />
                      </div>
                      <div className="text-[10px] font-mono text-[#71717A] truncate mt-1">
                        {src.uri}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#52525B] leading-relaxed">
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
