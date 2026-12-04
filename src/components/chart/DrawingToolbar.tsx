import {
  ArrowDownRight,
  ArrowRightLeft,
  ArrowUpRight,
  Circle as CircleIcon,
  ChevronDown,
  Eraser,
  Hexagon,
  Magnet,
  Minus,
  MousePointer2,
  Pencil,
  PenTool,
  Percent,
  Redo2,
  Ruler,
  Scale,
  SeparatorVertical,
  Slash,
  Square,
  Triangle,
  Trash2,
  TrendingUp,
  Type,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import type { MagnetMode, ToolId } from '../../drawing';
import { TOOL_LABELS } from '../../drawing';

interface ToolbarItem {
  id: ToolId;
  icon: ReactNode;
  label: string;
  shortcut?: string;
}

interface ToolbarGroup {
  id: string;
  label: string;
  icon: ReactNode;
  items: ToolbarItem[];
}

const GROUPS: ToolbarGroup[] = [
  {
    id: 'lines',
    label: '线条工具',
    icon: <Slash size={16} />,
    items: [
      { id: 'trendLine', icon: <Slash size={14} />, label: '趋势线', shortcut: 'T' },
      { id: 'ray', icon: <TrendingUp size={14} />, label: '射线' },
      { id: 'extendedLine', icon: <ArrowRightLeft size={14} />, label: '延长线' },
      { id: 'horizontalLine', icon: <Minus size={14} />, label: '水平线', shortcut: 'H' },
      { id: 'verticalLine', icon: <SeparatorVertical size={14} />, label: '垂直线', shortcut: 'L' },
    ],
  },
  {
    id: 'shapes',
    label: '形状工具',
    icon: <Square size={16} />,
    items: [
      { id: 'rectangle', icon: <Square size={14} />, label: '矩形', shortcut: 'R' },
      { id: 'circle', icon: <CircleIcon size={14} />, label: '圆形' },
      { id: 'ellipse', icon: <CircleIcon size={14} className="scale-y-75" />, label: '椭圆' },
      { id: 'triangle', icon: <Triangle size={14} />, label: '三角形' },
      { id: 'polygon', icon: <Hexagon size={14} />, label: '多边形' },
      { id: 'path', icon: <Pencil size={14} />, label: '自由画线', shortcut: 'P' },
    ],
  },
  {
    id: 'annotations',
    label: '标注工具',
    icon: <PenTool size={16} />,
    items: [
      { id: 'arrow', icon: <ArrowUpRight size={14} />, label: '箭头', shortcut: 'A' },
      { id: 'text', icon: <Type size={14} />, label: '文字', shortcut: 'X' },
      { id: 'fibRetracement', icon: <Percent size={14} />, label: '斐波那契回撤' },
    ],
  },
  {
    id: 'positions',
    label: '仓位工具',
    icon: <Scale size={16} />,
    items: [
      { id: 'longPosition', icon: <ArrowUpRight size={14} />, label: '多头仓位' },
      { id: 'shortPosition', icon: <ArrowDownRight size={14} />, label: '空头仓位' },
      { id: 'riskReward', icon: <Scale size={14} />, label: '风险收益比' },
      { id: 'measure', icon: <Ruler size={14} />, label: '测量' },
    ],
  },
];

const CURSOR_ITEM: ToolbarItem = {
  id: 'select',
  icon: <MousePointer2 size={16} />,
  label: '选择 / 移动',
  shortcut: 'V',
};

const MAGNET_LABEL: Record<MagnetMode, string> = {
  off: '磁吸：关闭',
  weak: '磁吸：弱',
  strong: '磁吸：强',
};

export interface DrawingToolbarProps {
  tool: ToolId;
  onToolChange: (t: ToolId) => void;
  magnetMode: MagnetMode;
  onMagnetChange: (m: MagnetMode) => void;
  canUndo: boolean;
  canRedo: boolean;
  hasDrawings: boolean;
  hasSelection: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  onClear: () => void;
}

function IconBtn({
  title,
  active = false,
  danger = false,
  disabled = false,
  badge,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  badge?: ReactNode;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent md:h-7 md:w-7 ${
        active
          ? 'bg-accent/25 text-accent'
          : danger
            ? disabled
              ? 'cursor-not-allowed text-text-muted/40'
              : 'text-text-secondary hover:bg-down-dim hover:text-down'
            : disabled
              ? 'cursor-not-allowed text-text-muted/40'
              : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
    >
      {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-accent" />}
      {children}
      {badge && <span className="absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full bg-accent" />}
    </button>
  );
}

function GroupBtn({
  group,
  activeTool,
  onPick,
}: {
  group: ToolbarGroup;
  activeTool: ToolId;
  onPick: (t: ToolId) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = group.items.some((i) => i.id === activeTool);
  return (
    <div className="relative" onPointerDown={(e) => e.stopPropagation()}>
      <IconBtn
        title={`${group.label} (${group.items.map((i) => TOOL_LABELS[i.id]).join(', ')})`}
        active={active}
        onClick={() => setOpen((o) => !o)}
        badge={active}
      >
        {group.icon}
        <ChevronDown size={10} className="pointer-events-none absolute bottom-0 right-0.5 opacity-70" />
      </IconBtn>
      {open && (
        <>
          <button
            type="button"
            aria-label="关闭工具菜单"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            aria-label={group.label}
            className="absolute left-full top-0 z-40 ml-1 flex flex-col rounded-md border border-bg-border bg-bg-panel p-1 shadow-neo md:min-w-[160px] max-md:left-1/2 max-md:-translate-x-1/2 max-md:bottom-full max-md:top-auto max-md:mb-1 max-md:flex-row max-md:flex-wrap max-md:min-w-0"
          >
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onPick(item.id);
                  setOpen(false);
                }}
                className={`flex items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[11px] transition-colors ${
                  activeTool === item.id ? 'bg-accent/25 text-accent' : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="whitespace-nowrap">{item.label}</span>
                {item.shortcut && (
                  <span className="ml-auto rounded-sm border border-bg-border px-1 font-mono text-[9px] text-text-muted">
                    {item.shortcut}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function DrawingToolbar({
  tool,
  onToolChange,
  magnetMode,
  onMagnetChange,
  canUndo,
  canRedo,
  hasDrawings,
  hasSelection,
  onUndo,
  onRedo,
  onDelete,
  onClear,
}: DrawingToolbarProps) {
  const nextMagnet: MagnetMode =
    magnetMode === 'off' ? 'weak' : magnetMode === 'weak' ? 'strong' : 'off';
  return (
    <div
      className="flex max-w-[calc(100vw-16px)] flex-row flex-wrap items-center gap-0.5 rounded-md border border-bg-border bg-bg-panel/95 p-1 shadow-neo backdrop-blur-sm md:max-w-none md:flex-col"
      onPointerDown={(e) => e.stopPropagation()}
      role="toolbar"
      aria-label="绘图工具"
    >
      <IconBtn
        title={`${CURSOR_ITEM.label} (${CURSOR_ITEM.shortcut})`}
        active={tool === 'select'}
        onClick={() => onToolChange('select')}
      >
        {CURSOR_ITEM.icon}
      </IconBtn>

      {GROUPS.map((g) => (
        <GroupBtn key={g.id} group={g} activeTool={tool} onPick={onToolChange} />
      ))}

      <span className="mx-1 h-5 w-px bg-bg-border max-md:my-0.5 max-md:h-px max-md:w-5 md:my-1 md:h-px md:w-5" />

      <IconBtn
        title={hasSelection ? '删除选中绘图（Del）' : '删除选中绘图'}
        danger
        disabled={!hasSelection}
        onClick={onDelete}
      >
        <Eraser size={16} />
      </IconBtn>
      <IconBtn title="撤销（Ctrl+Z）" disabled={!canUndo} onClick={onUndo}>
        <Undo2 size={16} />
      </IconBtn>
      <IconBtn title="重做（Ctrl+Shift+Z）" disabled={!canRedo} onClick={onRedo}>
        <Redo2 size={16} />
      </IconBtn>
      <IconBtn title="清除全部绘图" danger disabled={!hasDrawings} onClick={onClear}>
        <Trash2 size={16} />
      </IconBtn>
      <IconBtn title={`${MAGNET_LABEL[magnetMode]} — click to switch`} active={magnetMode !== 'off'} onClick={() => onMagnetChange(nextMagnet)}>
        <Magnet size={16} />
      </IconBtn>
    </div>
  );
}
