import {
  Boxes,
  BriefcaseBusiness,
  FlaskConical,
  GraduationCap,
  Settings,
  Shield,
  Trophy,
} from 'lucide-react';

const navItems = [
  { id: 'academy', label: '学习', icon: GraduationCap },
  { id: 'challenges', label: '挑战', icon: Trophy },
  { id: 'labs', label: '靶场', icon: FlaskConical },
  { id: 'cases', label: '案例', icon: BriefcaseBusiness },
  { id: 'content', label: '内容包', icon: Boxes },
  { id: 'settings', label: '设置', icon: Settings },
];

export function TopNavigation({ activeView, onViewChange }) {
  return (
    <header className="site-header">
      <div className="brand">
        <div className="brand-mark"><Shield size={19} aria-hidden="true" /></div>
        <div className="brand-copy">
          <h1 className="brand-title">ReLum <span>Next</span></h1>
          <p className="brand-subtitle">本地靶场工作台</p>
        </div>
      </div>

      <nav className="top-nav" aria-label="主导航">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              type="button"
              aria-label={item.label}
              className={`nav-item ${activeView === item.id ? 'active' : ''}`}
              key={item.id}
              onClick={() => onViewChange(item.id)}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
