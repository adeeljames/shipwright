import { useEffect, useRef, useState } from 'react';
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
  ArchitectureLayer,
  ArchitectureNode,
  ProductionBundle,
} from '../types/shipwright.ts';

interface ArchitectureCanvasPanelProps {
  bundle: ProductionBundle;
}

const NODE_WIDTH = 216;
const NODE_HEIGHT = 96;

const LAYER_META: Record<
  ArchitectureLayer,
  { label: string; color: string; icon: typeof Globe }
> = {
  edge: { label: 'Edge & Ingress', color: '#38BDF8', icon: Globe },
  compute: { label: 'Compute & Runtime', color: '#60A5FA', icon: Server },
  ai_ml: { label: 'AI / ML Layer', color: '#C084FC', icon: Bot },
  data: { label: 'Data & Storage', color: '#10B981', icon: Database },
  security_ops: {
    label: 'Security & Ops',
    color: '#F59E0B',
    icon: Shield,
  },
};

function computeEdgePath(
  fromNode: ArchitectureNode,
  toNode: ArchitectureNode
): { d: string; midX: number; midY: number } {
  const fromCenterX = fromNode.x + NODE_WIDTH / 2;
  const fromCenterY = fromNode.y + NODE_HEIGHT / 2;
  const toCenterX = toNode.x + NODE_WIDTH / 2;
  const toCenterY = toNode.y + NODE_HEIGHT / 2;

  const dx = toCenterX - fromCenterX;
  const dy = toCenterY - fromCenterY;

  let startX = fromCenterX;
  let startY = fromCenterY;
  let endX = toCenterX;
  let endY = toCenterY;

  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx >= 0) {
      startX = fromNode.x + NODE_WIDTH;
      endX = toNode.x;
    } else {
      startX = fromNode.x;
      endX = toNode.x + NODE_WIDTH;
    }
    const controlOffset = Math.max(48, Math.abs(endX - startX) * 0.45);
    const c1x = dx >= 0 ? startX + controlOffset : startX - controlOffset;
    const c2x = dx >= 0 ? endX - controlOffset : endX + controlOffset;
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    return {
      d: `M ${startX} ${startY} C ${c1x} ${startY}, ${c2x} ${endY}, ${endX} ${endY}`,
      midX,
      midY,
    };
  } else {
    if (dy >= 0) {
      startY = fromNode.y + NODE_HEIGHT;
      endY = toNode.y;
    } else {
      startY = fromNode.y;
      endY = toNode.y + NODE_HEIGHT;
    }
    const controlOffset = Math.max(40, Math.abs(endY - startY) * 0.45);
    const c1y = dy >= 0 ? startY + controlOffset : startY - controlOffset;
    const c2y = dy >= 0 ? endY - controlOffset : endY + controlOffset;
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    return {
      d: `M ${startX} ${startY} C ${startX} ${c1y}, ${endX} ${c2y}, ${endX} ${endY}`,
      midX,
      midY,
    };
  }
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
  const [nodes, setNodes] = useState<ArchitectureNode[]>(architecture.nodes);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    architecture.nodes[0]?.id ?? ''
  );
  const [zoom, setZoom] = useState(0.88);
  const [pan, setPan] = useState({ x: 24, y: 24 });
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

  useEffect(() => {
    setNodes(architecture.nodes);
    setSelectedNodeId(architecture.nodes[0]?.id ?? '');
    setZoom(0.88);
    setPan({ x: 24, y: 24 });
  }, [architecture]);

  const selectedNode =
    nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;

  const handleResetLayout = () => {
    setNodes(architecture.nodes);
    setZoom(0.88);
    setPan({ x: 24, y: 24 });
  };

  const handleFitView = () => {
    if (!canvasRef.current || nodes.length === 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + NODE_WIDTH));
    const maxY = Math.max(...nodes.map((n) => n.y + NODE_HEIGHT));
    const contentW = Math.max(400, maxX - minX + 80);
    const contentH = Math.max(300, maxY - minY + 80);
    const nextZoom = Math.min(
      1.15,
      Math.max(0.35, Math.min(rect.width / contentW, rect.height / contentH))
    );
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(
        (rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom
      ),
      y: Math.round(
        (rect.height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom
      ),
    });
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
    const minX = Math.min(...nodes.map((n) => n.x)) - 40;
    const minY = Math.min(...nodes.map((n) => n.y)) - 40;
    const maxX = Math.max(...nodes.map((n) => n.x + NODE_WIDTH)) + 40;
    const maxY = Math.max(...nodes.map((n) => n.y + NODE_HEIGHT)) + 40;
    const width = Math.max(800, maxX - minX);
    const height = Math.max(500, maxY - minY);

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const edgesSvg = architecture.edges
      .map((edge) => {
        const from = nodeMap.get(edge.from);
        const to = nodeMap.get(edge.to);
        if (!from || !to) return '';
        const { d, midX, midY } = computeEdgePath(from, to);
        return `
          <path d="${d}" fill="none" stroke="#475569" stroke-width="1.75" marker-end="url(#arrow)" />
          <rect x="${midX - 46}" y="${midY - 10}" width="92" height="20" rx="4" fill="#0F141B" stroke="#212A36" />
          <text x="${midX}" y="${midY + 4}" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="10">${escapeXml(edge.protocol || edge.label)}</text>
        `;
      })
      .join('\n');

    const nodesSvg = nodes
      .map((node) => {
        const meta = LAYER_META[node.layer] ?? LAYER_META.compute;
        return `
          <g transform="translate(${node.x}, ${node.y})">
            <rect width="${NODE_WIDTH}" height="${NODE_HEIGHT}" rx="8" fill="#0F141B" stroke="#212A36" stroke-width="1.25" />
            <text x="14" y="24" fill="${meta.color}" font-family="sans-serif" font-size="10" font-weight="600">${escapeXml(meta.label)}</text>
            <text x="14" y="46" fill="#F1F5F9" font-family="sans-serif" font-size="13" font-weight="700">${escapeXml(node.label)}</text>
            <text x="14" y="66" fill="#94A3B8" font-family="monospace" font-size="11">${escapeXml(node.service)}</text>
            <text x="14" y="83" fill="#64748B" font-family="sans-serif" font-size="10">${escapeXml(node.tier)}</text>
          </g>
        `;
      })
      .join('\n');

    const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#090C10" />
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
    </marker>
  </defs>
  ${edgesSvg}
  ${nodesSvg}
</svg>`;

    const blob = new Blob([svgDoc], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bundle.cloudPlatform.toLowerCase().replace(/\s+/g, '-')}-architecture.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-[#212A36] bg-[#0F141B] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#F1F5F9]">
            {architecture.title}
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 max-w-2xl leading-relaxed">
            {architecture.summary}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#090C10] border border-[#212A36] rounded-md">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))
              }
              aria-label="Zoom out"
              className="p-2 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-[#CBD5E1] tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))
              }
              aria-label="Zoom in"
              className="p-2 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFitView}
            className="px-3 py-2 text-xs font-medium bg-[#161D27] border border-[#212A36] rounded-md text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Fit View</span>
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            className="px-3 py-2 text-xs font-medium bg-[#161D27] border border-[#212A36] rounded-md text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleExportSvg}
            className="px-3 py-2 text-xs font-medium bg-[#38BDF8] text-[#090C10] rounded-md hover:bg-[#7DD3FC] flex items-center gap-1.5 whitespace-nowrap font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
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
                Math.min(1.6, Math.max(0.35, Number((z + delta).toFixed(2))))
              );
            }
          }}
          className="xl:col-span-8 2xl:col-span-9 relative overflow-hidden workbench-grid-bg min-h-[420px] sm:min-h-[520px] select-none touch-none cursor-grab active:cursor-grabbing"
        >
          {/* Layer Legend */}
          <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 rounded bg-[#0F141B]/90 border border-[#212A36] text-[11px] text-[#94A3B8] pointer-events-none">
            {(Object.keys(LAYER_META) as ArchitectureLayer[]).map((layer) => (
              <span key={layer} className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-xs"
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
            {/* SVG Edges Layer */}
            <svg
              data-canvas-bg="true"
              className="overflow-visible pointer-events-none"
              width="1400"
              height="800"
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
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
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
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                </marker>
              </defs>

              {architecture.edges.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) return null;

                const isHighlighted =
                  selectedNode?.id === edge.from || selectedNode?.id === edge.to;
                const { d, midX, midY } = computeEdgePath(fromNode, toNode);
                const tagText = edge.protocol || edge.label;

                return (
                  <g key={edge.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={isHighlighted ? '#38BDF8' : '#334155'}
                      strokeWidth={isHighlighted ? 2 : 1.5}
                      markerEnd={
                        isHighlighted
                          ? 'url(#shipwright-arrow)'
                          : 'url(#shipwright-arrow-muted)'
                      }
                    />
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-Math.max(40, tagText.length * 3.6 + 10)}
                        y={-10}
                        width={Math.max(80, tagText.length * 7.2 + 20)}
                        height={20}
                        rx={4}
                        fill="#090C10"
                        stroke={isHighlighted ? '#38BDF8' : '#212A36'}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dy="3.5"
                        fill={isHighlighted ? '#F1F5F9' : '#94A3B8'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {tagText}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Interactive Draggable Service Nodes */}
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
                  }}
                  className={`absolute top-0 left-0 rounded-lg p-3.5 border transition-colors cursor-move select-none touch-none ${
                    isSelected
                      ? 'bg-[#161D27] border-[#38BDF8]'
                      : 'bg-[#0F141B] border-[#212A36] hover:border-[#334155]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: meta.color }}
                      />
                      <span
                        className="text-[10px] font-medium truncate"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </div>
                  </div>

                  <div className="text-[13px] font-semibold text-[#F1F5F9] leading-snug truncate">
                    {node.label}
                  </div>
                  <div className="text-[11px] font-mono text-[#94A3B8] truncate mt-0.5">
                    {node.service}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden sm:block absolute bottom-3 left-3 px-3 py-1.5 rounded bg-[#0F141B]/90 border border-[#212A36] text-[11px] text-[#94A3B8] pointer-events-none">
            Drag nodes to rearrange · Drag background to pan · Click any node to
            inspect
          </div>
        </div>

        {/* Right Inspector & Grounded Sources */}
        <aside className="xl:col-span-4 2xl:col-span-3 border-t xl:border-t-0 xl:border-l border-[#212A36] bg-[#0F141B] flex flex-col overflow-y-auto">
          {selectedNode && (
            <div className="p-5 border-b border-[#212A36] space-y-4">
              <div>
                <div className="text-[11px] font-medium text-[#38BDF8]">
                  {LAYER_META[selectedNode.layer]?.label ?? 'Cloud Service'} ·{' '}
                  {cloudPlatform}
                </div>
                <h3 className="text-base font-bold text-[#F1F5F9] mt-1">
                  {selectedNode.label}
                </h3>
                <div className="text-xs font-mono text-[#CBD5E1] mt-0.5">
                  {selectedNode.service}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-[#64748B] mb-1">Recommended Tier</div>
                  <div className="text-[#F1F5F9] font-mono">
                    {selectedNode.tier}
                  </div>
                </div>

                <div>
                  <div className="text-[#64748B] mb-1">Architectural Role</div>
                  <p className="text-[#CBD5E1] leading-relaxed">
                    {selectedNode.description}
                  </p>
                </div>

                <div>
                  <div className="text-[#64748B] mb-1">
                    Security &amp; Network Boundary
                  </div>
                  <p className="text-[#10B981] leading-relaxed">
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
                <Activity className="w-3.5 h-3.5 text-[#38BDF8]" />
                <h4 className="text-xs font-semibold text-[#F1F5F9]">
                  Web-Grounded Architecture Sources
                </h4>
              </div>
              {architecture.researchSummary && (
                <button
                  type="button"
                  onClick={() => setShowResearch((prev) => !prev)}
                  className="text-[11px] text-[#38BDF8] hover:underline cursor-pointer"
                >
                  {showResearch ? 'Hide Notes' : 'Read Notes'}
                </button>
              )}
            </div>

            {showResearch && architecture.researchSummary && (
              <div className="p-3 rounded bg-[#090C10] border border-[#212A36] text-xs text-[#CBD5E1] leading-relaxed max-h-56 overflow-y-auto whitespace-pre-wrap">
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
                      className="block p-2.5 rounded bg-[#090C10] border border-[#212A36] hover:border-[#38BDF8]/60 transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-[#CBD5E1] group-hover:text-[#F1F5F9] line-clamp-2 leading-snug">
                          {src.title}
                        </span>
                        <ExternalLink className="w-3 h-3 text-[#64748B] group-hover:text-[#38BDF8] shrink-0 mt-0.5" />
                      </div>
                      <div className="text-[10px] font-mono text-[#64748B] truncate mt-1">
                        {src.uri}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#64748B] leading-relaxed">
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
