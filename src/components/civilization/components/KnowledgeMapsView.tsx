import React, { useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { KNOWLEDGE_MAPS } from '../data/knowledgeMaps';
import { BOOK_SECTIONS } from '../data/curriculum';
import { CivLang } from '../types';

interface KnowledgeMapsViewProps {
  lang: CivLang;
  onOpenSection: (sectionId: number) => void;
  onOpenLesson: (lessonId: string) => void;
}

export const KnowledgeMapsView: React.FC<KnowledgeMapsViewProps> = ({
  lang,
  onOpenSection,
  onOpenLesson,
}) => {
  const [mapId, setMapId] = useState(KNOWLEDGE_MAPS[0].id);
  const currentMap = KNOWLEDGE_MAPS.find((m) => m.id === mapId) || KNOWLEDGE_MAPS[0];
  const [selectedNodeId, setSelectedNodeId] = useState<string>(currentMap.nodes[0]?.id || '');

  const activeNode =
    currentMap.nodes.find((n) => n.id === selectedNodeId) || currentMap.nodes[0];
  const linkedSection = activeNode
    ? BOOK_SECTIONS.find((s) => s.id === activeNode.sectionId)
    : undefined;

  const handleSelectMap = (nextId: string) => {
    setMapId(nextId);
    const nextMap = KNOWLEDGE_MAPS.find((m) => m.id === nextId);
    setSelectedNodeId(nextMap?.nodes[0]?.id || '');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#0B1526]/12 pb-4">
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
          {lang === 'vi' ? '8 Bản đồ Tri thức Tương tác' : 'Eight Interactive Knowledge Maps'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
          {lang === 'vi'
            ? 'Mạng lưới liên kết giữa các ngành khoa học và hạ tầng'
            : 'Interdependencies across survival, science, craft, and society'}
        </h2>
      </div>

      {/* Selector */}
      <div className="flex flex-wrap gap-2">
        {KNOWLEDGE_MAPS.map((map) => (
          <button
            key={map.id}
            type="button"
            onClick={() => handleSelectMap(map.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-sans font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              map.id === currentMap.id
                ? 'bg-[#0B1526] text-[#F7F2E7]'
                : 'bg-white border border-[#0B1526]/15 text-[#334155] hover:border-[#C9A24B]'
            }`}
          >
            {map.title[lang]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-[#0B1526] border border-[#C9A24B]/30 p-4 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans text-[#CBD5E1]">
            <span className="font-semibold text-[#F7F2E7]">{currentMap.title[lang]}</span>
            <span>
              {currentMap.nodes.length} {lang === 'vi' ? 'nút' : 'nodes'} · {currentMap.edges.length}{' '}
              {lang === 'vi' ? 'liên kết' : 'connections'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 1000 520"
              className="w-full min-w-[540px] h-auto rounded-xl bg-[#0E1B30]"
              role="img"
              aria-label={currentMap.title[lang]}
            >
              {/* Subtle grid */}
              <defs>
                <pattern id="civ-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(201,162,75,0.08)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="1000" height="520" fill="url(#civ-grid)" />

              {/* Edges */}
              {currentMap.edges.map((edge, idx) => {
                const from = currentMap.nodes.find((n) => n.id === edge.from);
                const to = currentMap.nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const isConnected =
                  activeNode && (activeNode.id === from.id || activeNode.id === to.id);
                return (
                  <line
                    key={idx}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={isConnected ? '#C9A24B' : 'rgba(247,242,231,0.28)'}
                    strokeWidth={isConnected ? 3 : 2}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Nodes */}
              {currentMap.nodes.map((node) => {
                const selected = activeNode?.id === node.id;
                const fill =
                  node.tier === 'foundation'
                    ? '#1E3A5F'
                    : node.tier === 'bridge'
                    ? '#2A4365'
                    : '#3B2F18';
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    style={{ cursor: 'pointer' }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedNodeId(node.id);
                    }}
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={selected ? 46 : 38}
                      fill={selected ? '#C9A24B' : fill}
                      stroke={selected ? '#F7F2E7' : '#C9A24B'}
                      strokeWidth={selected ? 3 : 1.5}
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill={selected ? '#0B1526' : '#F7F2E7'}
                    >
                      CH {String(node.sectionId).padStart(2, '0')}
                    </text>
                    <rect
                      x={node.x - 86}
                      y={node.y + 48}
                      width="172"
                      height="26"
                      rx="6"
                      fill="rgba(11,21,38,0.88)"
                    />
                    <text
                      x={node.x}
                      y={node.y + 65}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill="#F7F2E7"
                    >
                      {node.label[lang]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="font-sans text-xs text-[#CBD5E1]">{currentMap.description[lang]}</p>
        </div>

        {/* Selected Node Details */}
        {activeNode && (
          <aside className="lg:col-span-4 rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#8B6A21] uppercase">
                {activeNode.tier} · CH {String(activeNode.sectionId).padStart(2, '0')}
              </p>
              <h3 className="text-xl font-semibold text-[#0B1526]">{activeNode.label[lang]}</h3>
              <p className="font-sans text-sm text-[#334155] leading-relaxed">
                {activeNode.detail[lang]}
              </p>
            </div>

            {linkedSection && (
              <div className="rounded-xl bg-[#F7F2E7] p-3.5 space-y-1 text-xs font-sans text-[#0B1526]">
                <div className="font-bold">{linkedSection.title[lang]}</div>
                <p className="text-[#475569] leading-relaxed">{linkedSection.whyItMatters[lang]}</p>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => onOpenLesson(activeNode.lessonId)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1526] hover:bg-[#14233C] px-4 py-2.5 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[#C9A24B]" />
                <span>{lang === 'vi' ? 'Mở bài học video' : 'Open linked lesson'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSection(activeNode.sectionId)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B1526]/20 hover:bg-[#F7F2E7] px-4 py-2.5 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer"
              >
                <span>{lang === 'vi' ? 'Đọc chương bách khoa' : 'Read book section'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
