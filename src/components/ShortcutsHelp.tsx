import { Button, Modal } from './ui';

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: '回放',
    items: [
      ['空格键', '播放 / 暂停'],
      ['→', '下一根K线'],
      ['←', '上一根K线'],
      ['Shift + →', '前进5根K线'],
      ['Shift + ←', '后退5根K线'],
      ['+ / -', '回放速度'],
      ['Esc', '退出回放'],
    ],
  },
  {
    title: '交易市场',
    items: [
      ['1 – 7', '切换K线周期'],
      ['F', '切换全屏'],
      ['Alt + H', '打开帮助面板'],
      ['Ctrl + Z', '撤销绘图'],
    ],
  },
];

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-block rounded-sm border border-bg-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
      {children}
    </kbd>
  );
}

export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="键盘快捷键"
      subtitle="使用快捷键提升操作效率"
      labelledBy="shortcuts-title"
      onClose={onClose}
      footer={
        <Button variant="primary" onClick={onClose} autoFocus>
          知道了
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              {g.title}
            </div>
            <dl className="space-y-1.5">
              {g.items.map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <Kbd>{key}</Kbd>
                  <dd className="text-[11px] text-text-secondary">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-4 border-t border-bg-border pt-3 text-[11px] leading-snug text-text-muted">
        输入框中输入时快捷键不生效。提示：按右方向键可逐根显示K线。
      </p>
    </Modal>
  );
}
