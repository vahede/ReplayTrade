import { CandlestickChart, Keyboard, Play, Target } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Modal, Stat } from './ui';

const ONBOARDED_KEY = 'replaytrade:onboarded';

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markOnboarded(): void {
  try {
    localStorage.setItem(ONBOARDED_KEY, '1');
  } catch {
    /* ignore */
  }
}

interface Step {
  id: string;
  icon: React.ReactNode;
  title: string;
  body: string;
  kbd: string[];
  stats: { label: string; value: string; tone?: 'up' | 'down' }[];
}

const STEPS: Step[] = [
  {
    id: 'welcome',
    icon: <CandlestickChart size={22} className="text-accent" />,
    title: '欢迎使用 ReplayTrade',
    body: '逐根K线回放的模拟交易终端。直接在浏览器中复盘历史行情、验证交易决策并记录完整交易过程。',
    kbd: ['Alt+H', '快捷键'],
    stats: [
      { label: '交易市场', value: '14' },
      { label: 'K线周期', value: '7' },
      { label: '模拟账户资金', value: '$10,000' },
    ],
  },
  {
    id: 'replay',
    icon: <Play size={22} className="text-accent" />,
    title: '逐根K线回放',
    body: '点击「开始回放」手动选择K线，或点击「随机回放」自动选择起点，再按自己的节奏播放。回放时仅显示已揭示的行情。',
    kbd: ['空格键', '播放 / 暂停'],
    stats: [
      { label: '回放方式', value: '逐根播放' },
      { label: '播放速度', value: '0.25倍 – 10倍' },
    ],
  },
  {
    id: 'trading',
    icon: <Target size={22} className="text-accent" />,
    title: '支持风险管理的模拟交易',
    body: '通过交易面板下单并设置止损、止盈。每笔平仓交易都会记录R倍数，并计入交易统计和净值曲线。',
    kbd: ['→', '下一根K线'],
    stats: [
      { label: 'R倍数', value: '自动记录' },
      { label: '交易统计', value: '实时' },
    ],
  },
  {
    id: 'shortcuts',
    icon: <Keyboard size={22} className="text-accent" />,
    title: '快捷键操作',
    body: '数字键1–7切换周期，方向键逐根回放，+/-调整速度，F切换全屏，Alt+H打开快捷键帮助。',
    kbd: ['1–7', 'K线周期'],
    stats: [
      { label: '快捷键', value: '12+' },
      { label: '撤销绘图', value: 'Ctrl+Z' },
    ],
  },
];

interface OnboardingOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function OnboardingOverlay({ open, onClose }: OnboardingOverlayProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  if (!current) return null;

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  const finish = useCallback(() => {
    markOnboarded();
    onClose();
  }, [onClose]);

  if (!open) return null;

  const isLast = step === STEPS.length - 1;

  return (
    <Modal
      title={
        <span className="flex items-center gap-2">
          <CandlestickChart size={16} className="text-accent" />
          ReplayTrade 快速入门
        </span>
      }
      subtitle="约20秒即可了解主要功能"
      labelledBy="onboarding-title"
      onClose={finish}
      footer={
        <>
          {isLast ? (
            <Button variant="primary" size="lg" onClick={finish} autoFocus>
              开始交易
            </Button>
          ) : (
            <Button variant="primary" size="lg" onClick={() => setStep((s) => s + 1)} autoFocus>
              下一步
            </Button>
          )}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="text-[11px] font-semibold text-text-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              返回
            </button>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {STEPS.map((s, i) => (
                <span
                  key={s.id}
                  className={`h-1.5 w-4 rounded-full transition-colors ${
                    i === step ? 'bg-accent' : i < step ? 'bg-accent/40' : 'bg-bg-hover'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={finish}
              className="text-[11px] font-semibold text-text-muted hover:text-text-secondary"
            >
              跳过
            </button>
          </div>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-bg-border bg-bg-elevated">
            {current.icon}
          </div>
          <div>
            <Badge tone="accent">第 {step + 1} / {STEPS.length} 步</Badge>
            <h3 className="mt-1 text-[15px] font-bold text-text-primary">{current.title}</h3>
          </div>
        </div>
        <p className="text-[12px] leading-relaxed text-text-secondary">{current.body}</p>
        <div className="grid grid-cols-2 gap-2">
          {current.stats.map((s) => (
            <Stat key={s.label} label={s.label} value={s.value} tone={s.tone ?? 'default'} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {current.kbd.map((k) => (
            <kbd
              key={k}
              className="rounded-sm border border-bg-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary"
            >
              {k}
            </kbd>
          ))}
        </div>
      </div>
    </Modal>
  );
}
