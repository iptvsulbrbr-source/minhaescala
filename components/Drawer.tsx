import React from 'react';
import { UserProfile } from '../types';
import { 
  CalendarDays, 
  MapPin, 
  Database, 
  PieChart, 
  Settings, 
  X,
  User,
  Stethoscope,
  Palmtree,
  Wallet
} from 'lucide-react';
import { FinancialMenuModal } from './FinancialMenuModal';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onAddSickNote: () => void;
  onAddVacation: () => void;
  onOpenLocation: () => void;
  onOpenSettings: () => void;
  onOpenBackup: () => void;
  onOpenSummary: () => void;
  onResetShift: () => void;
}

export const Drawer: React.FC<DrawerProps> = ({ 
    isOpen, 
    onClose, 
    user, 
    onAddSickNote, 
    onAddVacation, 
    onOpenLocation, 
    onOpenSettings, 
    onOpenBackup,
    onOpenSummary,
    onResetShift
}) => {
  const [isFinancialMenuOpen, setIsFinancialMenuOpen] = React.useState(false);

  const menuItems = [
    { icon: <CalendarDays size={20} />, label: 'Calendário', action: onClose },
    { 
      icon: <Stethoscope size={20} />, 
      label: 'Registrar Atestado', 
      action: () => { onAddSickNote(); onClose(); },
      highlight: 'red'
    },
    { 
      icon: <Palmtree size={20} />, 
      label: 'Agendar Férias', 
      action: () => { onAddVacation(); onClose(); },
      highlight: 'amber'
    },
    { 
        icon: <MapPin size={20} />, 
        label: 'Locais & Feriados', 
        action: () => { onOpenLocation(); onClose(); },
        highlight: 'emerald'
    },
    { 
        icon: <Wallet size={20} />, 
        label: 'Benefícios/Financeiro', 
        action: () => { setIsFinancialMenuOpen(true); }, // Keeps drawer open or handles nested
        highlight: 'cyan'
    },
    { 
      icon: <Database size={20} />, 
      label: 'Backup & Restore', 
      action: () => { onOpenBackup(); onClose(); },
      highlight: 'indigo'
    },
    { 
      icon: <PieChart size={20} />, 
      label: 'Resumo / Relatório', 
      action: () => { onOpenSummary(); onClose(); },
      highlight: 'purple'
    },
    { 
      icon: <Settings size={20} />, 
      label: 'Configurações', 
      action: () => { onOpenSettings(); onClose(); },
      highlight: 'blue'
    },
  ];

  return (
    <>
      {/* Overlay */}
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div 
        className={`fixed top-0 left-0 h-full w-[280px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-50 transform transition-transform duration-300 ease-out shadow-2xl ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-start bg-slate-50 dark:bg-slate-800/50">
          <div>
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mb-3 shadow-lg shadow-blue-900/50">
              <User className="text-white" size={24} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user.name}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Minha Escala Free</p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Menu Items */}
        <nav className="p-4 space-y-1">
          {menuItems.map((item, index) => {
             let itemClass = "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 active:scale-98 text-left ";
             
             if (item.highlight === 'red') {
                 itemClass += "bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 hover:text-red-700 dark:hover:text-red-300 mb-2 border border-red-500/20";
             } else if (item.highlight === 'amber') {
                 itemClass += "bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 hover:text-amber-700 dark:hover:text-amber-300 mb-2 border border-amber-500/20";
             } else if (item.highlight === 'emerald') {
                 itemClass += "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-700 dark:hover:text-emerald-300 mb-2 border border-emerald-500/20";
             } else if (item.highlight === 'cyan') {
                 itemClass += "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-700 dark:hover:text-cyan-300 mb-2 border border-cyan-500/20";
             } else if (item.highlight === 'blue') {
                 itemClass += "bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 hover:text-blue-700 dark:hover:text-blue-300 mb-2 border border-blue-500/20";
             } else if (item.highlight === 'indigo') {
                 itemClass += "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-700 dark:hover:text-indigo-300 mb-2 border border-indigo-500/20";
             } else if (item.highlight === 'purple') {
                 itemClass += "bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 hover:text-purple-700 dark:hover:text-purple-300 mb-2 border border-purple-500/20";
             } else {
                 itemClass += "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50";
             }

             return (
              <button
                key={index}
                className={itemClass}
                onClick={item.action}
              >
                <span className={item.highlight === 'red' ? 'text-red-500' : item.highlight === 'amber' ? 'text-amber-500' : item.highlight === 'emerald' ? 'text-emerald-500' : item.highlight === 'cyan' ? 'text-cyan-500' : item.highlight === 'blue' ? 'text-blue-500' : item.highlight === 'indigo' ? 'text-indigo-500' : item.highlight === 'purple' ? 'text-purple-500' : 'text-blue-500'}>{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <FinancialMenuModal 
        isOpen={isFinancialMenuOpen} 
        onClose={() => { setIsFinancialMenuOpen(false); onClose(); }} 
      />
    </>
  );
};