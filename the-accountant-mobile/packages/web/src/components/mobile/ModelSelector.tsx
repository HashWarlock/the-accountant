import { Shield, Zap, Brain, Eye, Sparkles } from 'lucide-react'
import { useSessionStore, REDPILL_MODELS, type RedpillModelId } from '../../stores'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select'

const MODEL_ICONS: Record<string, React.ReactNode> = {
  'openai/gpt-oss-120b': <Brain className="h-3.5 w-3.5 text-purple-500" />,
  'phala/deepseek-chat-v3-0324': <Sparkles className="h-3.5 w-3.5 text-blue-500" />,
  'phala/qwen2.5-vl-72b-instruct': <Eye className="h-3.5 w-3.5 text-cyan-500" />,
  'phala/qwen-2.5-7b-instruct': <Zap className="h-3.5 w-3.5 text-yellow-500" />,
  'phala/gemma-3-27b-it': <Brain className="h-3.5 w-3.5 text-green-500" />,
}

const BADGE_COLORS: Record<string, string> = {
  Recommended: 'bg-green-500/20 text-green-700 dark:text-green-400',
  Powerful: 'bg-purple-500/20 text-purple-700 dark:text-purple-400',
  Vision: 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-400',
  Fast: 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400',
  Balanced: 'bg-blue-500/20 text-blue-700 dark:text-blue-400',
}

interface ModelSelectorProps {
  compact?: boolean
  className?: string
}

/**
 * ModelSelector - Dropdown for selecting Redpill AI models
 *
 * All models run on TEE-protected infrastructure (Nvidia GPU TEE + Intel TDX).
 * Shows model name, parameter count, and badge for quick reference.
 */
export function ModelSelector({ compact = false, className = '' }: ModelSelectorProps) {
  const selectedModel = useSessionStore((state) => state.selectedModel)
  const setModel = useSessionStore((state) => state.setModel)

  const currentModel = REDPILL_MODELS.find((m) => m.id === selectedModel) || REDPILL_MODELS[0]

  return (
    <Select value={selectedModel} onValueChange={(value) => setModel(value as RedpillModelId)}>
      <SelectTrigger className={`h-9 ${compact ? 'w-auto min-w-[140px]' : 'w-full'} ${className}`}>
        <SelectValue>
          <div className="flex items-center gap-2">
            <Shield className="h-3 w-3 text-green-600" />
            {compact ? (
              <span className="text-xs font-medium truncate">{currentModel.name}</span>
            ) : (
              <span className="text-sm truncate">{currentModel.name}</span>
            )}
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end" className="w-[280px]">
        <div className="px-2 py-1.5 text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
          TEE-Protected Models
        </div>
        {REDPILL_MODELS.map((model) => (
          <SelectItem key={model.id} value={model.id} className="py-2.5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                {MODEL_ICONS[model.id] || <Brain className="h-3.5 w-3.5 text-muted-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{model.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold ${BADGE_COLORS[model.badge] || 'bg-muted text-muted-foreground'}`}>
                    {model.badge}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-muted-foreground">{model.params}</span>
                  <span className="text-[10px] text-muted-foreground/60">•</span>
                  <span className="text-[10px] text-muted-foreground/80">{model.description}</span>
                </div>
                <div className="text-[9px] text-green-600/80 mt-1 flex items-center gap-1">
                  <Shield className="h-2.5 w-2.5" />
                  {model.teeType}
                </div>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Inline model indicator for headers
 */
export function ModelBadge() {
  const selectedModel = useSessionStore((state) => state.selectedModel)
  const currentModel = REDPILL_MODELS.find((m) => m.id === selectedModel) || REDPILL_MODELS[0]

  return (
    <div className="inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium bg-green-500/10 text-green-700 dark:text-green-400 rounded-md border border-green-500/20">
      <Shield className="h-2.5 w-2.5" />
      <span>{currentModel.name}</span>
      <span className="text-green-500/60">({currentModel.params})</span>
    </div>
  )
}
