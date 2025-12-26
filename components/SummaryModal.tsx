import React, { useState, useEffect } from 'react';
import { X, PieChart, Briefcase, Smile, Clock, ChevronLeft, ChevronRight, AlertCircle, Stethoscope, Palmtree, CalendarDays, CalendarRange, Calendar, Wallet, TrendingDown, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';
import { getStatisticsForRange, MonthStatistics, getFinancialEntries, getAllEvents } from '../services/storage';
import { calculateFinancialStatement, calculateAggregatedFinancials, FinancialReport, AggregatedFinancialReport } from '../utils/financialCalculations';
import { getMonthName } from '../utils/dateUtils';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';

interface SummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ScreenMode = 'MENU' | 'REPORT';
type ReportType = 'MONTHLY' | 'ANNUAL' | 'CUSTOM';
type TabType = 'SHIFTS' | 'FINANCIAL';

export const SummaryModal: React.FC<SummaryModalProps> = ({ isOpen, onClose }) => {
  // Navigation State
  const [mode, setMode] = useState<ScreenMode>('MENU');
  const [reportType, setReportType] = useState<ReportType>('MONTHLY');
  const [activeTab, setActiveTab] = useState<TabType>('SHIFTS');

  // Logic State
  const [stats, setStats] = useState<MonthStatistics | null>(null);
  const [financials, setFinancials] = useState<FinancialReport | null>(null);
  const [aggregatedFinancials, setAggregatedFinancials] = useState<AggregatedFinancialReport | null>(null);
  const [showFinancialDetails, setShowFinancialDetails] = useState(false);
  
  // Monthly Logic
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  // Annual Logic
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  // Custom Logic (Changed to YYYY-MM string)
  const [customStartMonth, setCustomStartMonth] = useState(''); // Format: 2025-01
  const [customEndMonth, setCustomEndMonth] = useState(''); // Format: 2025-03

  // Reset when opening
  useEffect(() => {
    if (isOpen) {
      setMode('MENU');
      setStats(null);
      setFinancials(null);
      setAggregatedFinancials(null);
      setCurrentMonthDate(new Date());
      setActiveTab('SHIFTS');
      setShowFinancialDetails(false);
    }
  }, [isOpen]);

  // Recalculate stats when navigation parameters change in REPORT mode
  useEffect(() => {
    if (mode === 'REPORT' && isOpen) {
       calculateStats();
    }
  }, [currentMonthDate, selectedYear, mode, customStartMonth, customEndMonth]);

  if (!isOpen) return null;

  const calculateStats = () => {
     let start: Date, end: Date;
     // Financial Calculation Params
     let fStartM, fStartY, fEndM, fEndY;

     if (reportType === 'MONTHLY') {
         start = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth(), 1);
         end = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 0);
     } else if (reportType === 'ANNUAL') {
         start = new Date(parseInt(selectedYear), 0, 1);
         end = new Date(parseInt(selectedYear), 11, 31);
         fStartM = 0; fStartY = parseInt(selectedYear);
         fEndM = 11; fEndY = parseInt(selectedYear);
     } else {
         // Custom Month Range
         if (!customStartMonth || !customEndMonth) return;
         const [sy, sm] = customStartMonth.split('-').map(Number);
         const [ey, em] = customEndMonth.split('-').map(Number);
         
         start = new Date(sy, sm - 1, 1);
         // End date should be the last day of the end month
         end = new Date(ey, em, 0); 

         fStartM = sm - 1; fStartY = sy;
         fEndM = em - 1; fEndY = ey;
     }
     
     // 1. Shift Stats
     const data = getStatisticsForRange(start, end);
     setStats(data);

     // 2. Financial Stats
     const entries = getFinancialEntries();
     const events = getAllEvents();

     if (reportType === 'MONTHLY') {
         const finData = calculateFinancialStatement(currentMonthDate.getMonth(), currentMonthDate.getFullYear(), entries, events);
         setFinancials(finData);
         setAggregatedFinancials(null);
     } else {
         // Annual or Custom: Use Aggregation Logic
         if (fStartM !== undefined && fStartY !== undefined && fEndM !== undefined && fEndY !== undefined) {
             const aggData = calculateAggregatedFinancials(fStartM, fStartY, fEndM, fEndY, entries, events);
             setAggregatedFinancials(aggData);
             setFinancials(null);
         }
     }
  };

  const handleStartReport = (type: ReportType) => {
      setReportType(type);
      
      // If custom, verify dates first
      if (type === 'CUSTOM') {
          if (!customStartMonth || !customEndMonth) {
              alert("Selecione mês inicial e final.");
              return;
          }
          if (customStartMonth > customEndMonth) {
              alert("O mês final deve ser posterior ao inicial.");
              return;
          }
      }

      setMode('REPORT');
  };

  const handleBackToMenu = () => {
      setMode('MENU');
      setStats(null);
      setFinancials(null);
      setAggregatedFinancials(null);
      setShowFinancialDetails(false);
  };

  // --- Render Helpers ---

  const renderHeaderTitle = () => {
      if (mode === 'MENU') return 'Resumo / Relatório';
      if (reportType === 'MONTHLY') return 'Resumo Mensal';
      if (reportType === 'ANNUAL') return 'Resumo Anual';
      return 'Resumo Personalizado';
  };

  const formatCurrency = (val: number) => {
      return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const renderFinancialReport = () => {
      // Determine which data source to use
      let data: FinancialReport | undefined;
      let isAggregated = false;

      if (reportType === 'MONTHLY') {
          data = financials || undefined;
      } else {
          data = aggregatedFinancials?.total;
          isAggregated = true;
      }

      if (!data) return <div>Carregando...</div>;

      const hasActivity = data.totalGross > 0 || data.baseSalary > 0;

      if (!hasActivity) {
           return (
              <div className="text-center py-10 text-slate-500">
                  <Wallet size={40} className="mx-auto mb-2 opacity-50" />
                  <p>Nenhum dado financeiro encontrado para este período.</p>
                  <p className="text-xs mt-2">Cadastre seus ganhos no menu "Benefícios/Financeiro".</p>
              </div>
          );
      }

      return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 pb-10">
              
              {/* Cards Summary */}
              <div className="grid grid-cols-2 gap-3">
                   <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex flex-col items-center justify-center text-center col-span-2 shadow-lg shadow-emerald-900/10">
                        <span className="text-xs text-emerald-300 uppercase font-semibold mb-1">
                            {isAggregated ? 'Receita Líquida do Período' : 'Disponível no Mês (Líquido)'}
                        </span>
                        <span className="text-3xl font-bold text-white tracking-tight">{formatCurrency(data.totalNet)}</span>
                        <span className="text-[10px] text-emerald-400/70 mt-1">Já descontado despesas e adiantamentos</span>
                   </div>

                   <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex flex-col items-center">
                        <span className="text-[10px] text-slate-400 uppercase">Total Bruto</span>
                        <span className="text-lg font-bold text-slate-200">{formatCurrency(data.totalGross)}</span>
                   </div>
                   
                   <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex flex-col items-center">
                        <span className="text-[10px] text-slate-400 uppercase">Base Acumulada</span>
                        <span className="text-lg font-bold text-slate-200">{formatCurrency(data.baseSalary)}</span>
                   </div>
              </div>

              {/* AGGREGATED BREAKDOWN TOGGLE */}
              {isAggregated && aggregatedFinancials && aggregatedFinancials.breakdown.length > 0 && (
                  <div className="space-y-2">
                      <button 
                        onClick={() => setShowFinancialDetails(!showFinancialDetails)}
                        className="w-full flex items-center justify-between bg-slate-800 hover:bg-slate-700 px-4 py-3 rounded-xl border border-slate-700 transition-all text-sm font-medium text-blue-400"
                      >
                          <span className="flex items-center gap-2"><CalendarDays size={16} /> Ver Detalhes Mensais</span>
                          {showFinancialDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>

                      {showFinancialDetails && (
                          <div className="space-y-2 animate-in slide-in-from-top-2 fade-in">
                              {aggregatedFinancials.breakdown.map((item, idx) => (
                                  <div key={idx} className="flex items-center justify-between bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
                                      <div className="flex items-center gap-3">
                                          <div className="bg-slate-700 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-slate-300">
                                              {getMonthName(item.month).substring(0, 3)}
                                          </div>
                                          <span className="text-sm text-slate-200">{item.year}</span>
                                      </div>
                                      <div className="text-right">
                                          <div className="text-emerald-400 font-bold text-sm">{formatCurrency(item.report.totalNet)}</div>
                                          <div className="text-[10px] text-slate-500">Líquido</div>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
              )}

              {/* Detail List (Aggregated or Monthly) */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
                  <div className="p-3 bg-slate-800/80 border-b border-slate-700 flex items-center gap-2">
                      <TrendingUp size={16} className="text-green-500" />
                      <span className="text-sm font-bold text-white">Proventos (Entradas)</span>
                  </div>
                  <div className="p-4 space-y-3 text-sm">
                      <div className="flex justify-between items-center">
                          <span className="text-slate-300">Salário Líquido (após descontos)</span>
                          <span className="text-white font-mono">{formatCurrency(data.netSalary)}</span>
                      </div>
                      {data.income.vacationReceived > 0 && (
                          <div className="flex justify-between items-center text-amber-300">
                              <span>+ Férias Recebidas</span>
                              <span className="font-mono">{formatCurrency(data.income.vacationReceived)}</span>
                          </div>
                      )}
                      {data.income.thirteenth > 0 && (
                          <div className="flex justify-between items-center text-green-300">
                              <span>+ 13º Salário</span>
                              <span className="font-mono">{formatCurrency(data.income.thirteenth)}</span>
                          </div>
                      )}
                      {data.income.allowance > 0 && (
                          <div className="flex justify-between items-center text-cyan-300">
                              <span>+ Auxílios</span>
                              <span className="font-mono">{formatCurrency(data.income.allowance)}</span>
                          </div>
                      )}
                      {data.income.others > 0 && (
                          <div className="flex justify-between items-center text-purple-300">
                              <span>+ Outros Extras</span>
                              <span className="font-mono">{formatCurrency(data.income.others)}</span>
                          </div>
                      )}
                  </div>
              </div>

              {/* Deductions / Info */}
              {(data.deductions.advances > 0 || data.deductions.vacationDaysAmount > 0) && (
                  <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
                    <div className="p-3 bg-slate-800/80 border-b border-slate-700 flex items-center gap-2">
                        <TrendingDown size={16} className="text-red-400" />
                        <span className="text-sm font-bold text-white">Deduções / Ajustes</span>
                    </div>
                    <div className="p-4 space-y-3 text-sm">
                        {data.deductions.vacationDaysAmount > 0 && (
                            <div className="flex justify-between items-center text-slate-400">
                                <span>Dias de Férias ({data.details.vacationDaysCount}d)</span>
                                <span className="font-mono text-red-400">-{formatCurrency(data.deductions.vacationDaysAmount)}</span>
                            </div>
                        )}
                        {data.deductions.advances > 0 && (
                            <div className="flex justify-between items-center text-slate-400">
                                <span>Vales / Adiantamentos</span>
                                <span className="font-mono text-red-400">-{formatCurrency(data.deductions.advances)}</span>
                            </div>
                        )}
                         <div className="text-[10px] text-slate-500 italic pt-2 border-t border-slate-700/50">
                            * Valores já subtraídos do Salário Base para compor o Líquido.
                        </div>
                    </div>
                  </div>
              )}
          </div>
      );
  };

  const renderStats = () => {
    if (!stats) return <div className="p-4 text-center">Carregando...</div>;

    const totalDays = stats.workDays + stats.offDays + stats.vacationDays + stats.sickDays;
    const workPct = totalDays > 0 ? (stats.workDays / totalDays) * 100 : 0;
    const offPct = totalDays > 0 ? ((stats.offDays + stats.vacationDays) / totalDays) * 100 : 0;
    const sickPct = totalDays > 0 ? (stats.sickDays / totalDays) * 100 : 0;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
             {/* Work Days */}
             <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex flex-col items-center justify-center text-center">
                <Briefcase className="text-blue-500 mb-2" size={24} />
                <span className="text-2xl font-bold text-white">{stats.workDays}</span>
                <span className="text-xs text-blue-300 uppercase font-semibold">Dias Trabalhados</span>
             </div>

             {/* Off Days */}
             <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex flex-col items-center justify-center text-center">
                <Smile className="text-emerald-500 mb-2" size={24} />
                <span className="text-2xl font-bold text-white">{stats.offDays}</span>
                <span className="text-xs text-emerald-300 uppercase font-semibold">Folgas</span>
             </div>

             {/* Total Hours */}
             <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex flex-col items-center justify-center text-center col-span-2">
                <div className="flex items-center gap-2 mb-1">
                   <Clock className="text-slate-400" size={16} />
                   <span className="text-xs text-slate-400 uppercase font-semibold">Total de Horas</span>
                </div>
                <span className="text-3xl font-bold text-white font-mono">{stats.totalHours.toFixed(1)}h</span>
                <p className="text-[10px] text-slate-500 mt-1">Soma das horas trabalhadas no período</p>
             </div>

             {/* Vacation / Sick */}
             {(stats.vacationDays > 0 || stats.sickDays > 0) && (
                <div className="col-span-2 grid grid-cols-2 gap-3 animate-in slide-in-from-bottom-2">
                   {stats.vacationDays > 0 && (
                      <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex items-center justify-between">
                         <div className="flex items-center gap-2">
                            <Palmtree size={18} className="text-amber-500" />
                            <span className="text-sm text-amber-200">Férias</span>
                         </div>
                         <span className="font-bold text-white">{stats.vacationDays}d</span>
                      </div>
                   )}
                   {stats.sickDays > 0 && (
                      <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl flex items-center justify-between">
                         <div className="flex items-center gap-2">
                            <Stethoscope size={18} className="text-red-500" />
                            <span className="text-sm text-red-200">Atestados</span>
                         </div>
                         <span className="font-bold text-white">{stats.sickDays}d</span>
                      </div>
                   )}
                </div>
             )}
          </div>

          {/* Visual Ratio Bar */}
          {totalDays > 0 && (
            <div className="space-y-2">
               <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Distribuição do Período</h4>
               <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden flex">
                  <div style={{ width: `${workPct}%` }} className="h-full bg-blue-500" title="Trabalho" />
                  <div style={{ width: `${offPct}%` }} className="h-full bg-emerald-500" title="Folga/Férias" />
                  <div style={{ width: `${sickPct}%` }} className="h-full bg-red-500" title="Atestado" />
               </div>
               <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Trabalho: {Math.round(workPct)}%</span>
                  <span>Descanso: {Math.round(offPct)}%</span>
               </div>
            </div>
          )}

          {totalDays === 0 && (
             <div className="text-center py-6 text-slate-500 flex flex-col items-center">
                <AlertCircle size={30} className="mb-2 opacity-50" />
                <p>Nenhum dado registrado para este período.</p>
             </div>
          )}
        </div>
    );
  };

  const renderMenu = () => {
      const currentYear = new Date().getFullYear();
      const years = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2].map(String);

      return (
          <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
              <p className="text-slate-400 text-sm text-center">Selecione o tipo de relatório que deseja visualizar:</p>

              <div className="space-y-4">
                  {/* Option 1: Monthly */}
                  <button 
                    onClick={() => handleStartReport('MONTHLY')}
                    className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-4 rounded-xl flex items-center gap-4 transition-all group"
                  >
                      <div className="bg-blue-500/20 p-3 rounded-lg text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                          <CalendarDays size={24} />
                      </div>
                      <div className="text-left">
                          <h3 className="font-bold text-white">Resumo Mensal</h3>
                          <p className="text-xs text-slate-400">Visualize estatísticas mês a mês</p>
                      </div>
                      <ChevronRight className="ml-auto text-slate-500" />
                  </button>

                  {/* Option 2: Annual */}
                  <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl space-y-3">
                      <button 
                         onClick={() => handleStartReport('ANNUAL')}
                         className="w-full flex items-center gap-4 text-left group"
                      >
                         <div className="bg-purple-500/20 p-3 rounded-lg text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                            <Calendar size={24} />
                         </div>
                         <div className="flex-1">
                             <h3 className="font-bold text-white">Resumo Anual</h3>
                             <p className="text-xs text-slate-400">Acumulado do ano inteiro</p>
                         </div>
                      </button>
                      <div className="pl-[60px]">
                         <Select 
                            options={years.map(y => ({ value: y, label: `Ano ${y}` }))}
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="bg-slate-900 py-2 text-sm"
                         />
                         <Button 
                            variant="secondary" 
                            className="w-full mt-2 py-2 text-sm" 
                            onClick={() => handleStartReport('ANNUAL')}
                         >
                            Gerar Relatório {selectedYear}
                         </Button>
                      </div>
                  </div>

                  {/* Option 3: Custom Period (Modified for Months) */}
                  <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl space-y-3">
                      <div className="flex items-center gap-4">
                         <div className="bg-emerald-500/20 p-3 rounded-lg text-emerald-500">
                            <CalendarRange size={24} />
                         </div>
                         <div>
                             <h3 className="font-bold text-white">Período Específico</h3>
                             <p className="text-xs text-slate-400">Defina intervalo de meses</p>
                         </div>
                      </div>
                      <div className="pl-[60px] grid grid-cols-2 gap-2">
                          <Input 
                             type="month"
                             label="Mês Início"
                             value={customStartMonth}
                             onChange={(e) => setCustomStartMonth(e.target.value)}
                             className="bg-slate-900 py-1 text-xs"
                          />
                          <Input 
                             type="month"
                             label="Mês Fim"
                             value={customEndMonth}
                             onChange={(e) => setCustomEndMonth(e.target.value)}
                             className="bg-slate-900 py-1 text-xs"
                          />
                      </div>
                      <div className="pl-[60px]">
                          <Button 
                                variant="secondary" 
                                className="w-full py-2 text-sm"
                                onClick={() => handleStartReport('CUSTOM')}
                                disabled={!customStartMonth || !customEndMonth}
                            >
                                Gerar Relatório Personalizado
                            </Button>
                      </div>
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-800/50 p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
             {mode === 'REPORT' && (
                 <button onClick={handleBackToMenu} className="mr-1 hover:bg-slate-700 p-1 rounded-full text-slate-300">
                     <ChevronLeft size={20} />
                 </button>
             )}
             <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                <PieChart size={24} />
             </div>
             <div>
                <h2 className="text-lg font-bold text-white">{renderHeaderTitle()}</h2>
                <p className="text-xs text-slate-400">Estatísticas da sua escala</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-700">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto hide-scrollbar">
            {mode === 'MENU' ? renderMenu() : (
                <>
                    {/* Report Navigation Header */}
                    {reportType === 'MONTHLY' && (
                        <div className="flex items-center justify-between bg-slate-800 rounded-xl p-2 mb-4">
                            <button onClick={() => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1))} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white">
                                <ChevronLeft size={20} />
                            </button>
                            <h3 className="text-lg font-bold text-white capitalize">
                                {getMonthName(currentMonthDate.getMonth())} {currentMonthDate.getFullYear()}
                            </h3>
                            <button onClick={() => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1))} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white">
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    )}
                    
                    {reportType === 'ANNUAL' && (
                        <div className="flex items-center justify-center bg-slate-800 rounded-xl p-3 mb-4">
                            <h3 className="text-xl font-bold text-white">Ano {selectedYear}</h3>
                        </div>
                    )}

                    {reportType === 'CUSTOM' && (
                        <div className="bg-slate-800 rounded-xl p-3 mb-4 text-center">
                            <p className="text-xs text-slate-400 uppercase tracking-wider">Período Selecionado</p>
                            <h3 className="text-md font-bold text-white">
                                {customStartMonth} até {customEndMonth}
                            </h3>
                        </div>
                    )}

                    {/* TABS */}
                    <div className="flex border-b border-slate-800 mb-6">
                        <button 
                            onClick={() => setActiveTab('SHIFTS')}
                            className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'SHIFTS' ? 'text-blue-400 border-blue-400' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
                        >
                            Escala & Horas
                        </button>
                        <button 
                            onClick={() => setActiveTab('FINANCIAL')}
                            className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'FINANCIAL' ? 'text-emerald-400 border-emerald-400' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
                        >
                            Financeiro
                        </button>
                    </div>

                    {activeTab === 'SHIFTS' ? renderStats() : renderFinancialReport()}
                </>
            )}
        </div>
      </div>
    </div>
  );
};