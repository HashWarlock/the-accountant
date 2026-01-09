import { motion } from 'framer-motion'
import {
  FileSignature,
  CheckCircle,
  FileText,
  Monitor,
  Shield,
  Home
} from 'lucide-react'

export type TabId = 'home' | 'sign' | 'verify' | 'contract' | 'pc' | 'audit' | 'connect'

interface BottomNavigationProps {
  activeTab: TabId
  onTabChange: (tab: TabId) => void
  disabled?: boolean
}

const tabs = [
  { id: 'home' as TabId, icon: Home, label: 'Home' },
  { id: 'sign' as TabId, icon: FileSignature, label: 'Sign' },
  { id: 'verify' as TabId, icon: CheckCircle, label: 'Verify' },
  { id: 'contract' as TabId, icon: FileText, label: 'Contract' },
  { id: 'pc' as TabId, icon: Monitor, label: 'PC' },
  { id: 'audit' as TabId, icon: Shield, label: 'Audit' },
]

export function BottomNavigation({ activeTab, onTabChange, disabled = false }: BottomNavigationProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border z-50">
      <div className="max-w-7xl mx-auto px-2 py-2 safe-bottom">
        <div className="flex items-center justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                onClick={() => !disabled && onTabChange(tab.id)}
                disabled={disabled}
                className={`
                  relative flex flex-col items-center justify-center gap-1
                  px-3 py-2 rounded-lg transition-all duration-200
                  ${isActive ? 'text-primary' : 'text-muted-foreground'}
                  ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:text-primary hover:bg-primary/5 active:scale-95'}
                  min-w-[60px]
                `}
              >
                {/* Active indicator */}
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-primary/10 rounded-lg"
                    initial={false}
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}

                {/* Icon */}
                <div className="relative z-10">
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[2]'}`}
                  />
                </div>

                {/* Label */}
                <span
                  className={`
                    relative z-10 text-[10px] font-medium
                    ${isActive ? 'font-semibold' : ''}
                  `}
                >
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
