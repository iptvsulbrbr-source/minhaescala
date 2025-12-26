import { FinancialEntry, DayEvent } from "../types";

export interface FinancialReport {
  baseSalary: number; 
  netSalary: number; 
  
  deductions: {
      vacationDaysAmount: number; 
      advances: number; 
  };
  
  income: {
      vacationReceived: number; 
      thirteenth: number; 
      allowance: number; 
      pis: number; 
      others: number; 
  };

  totalGross: number; 
  totalNet: number; 
  
  details: {
      vacationDaysCount: number;
  };
}

export interface AggregatedFinancialReport {
    total: FinancialReport;
    breakdown: {
        month: number;
        year: number;
        report: FinancialReport;
    }[];
}

// Helper to count days between dates (inclusive)
const countDays = (start: Date, end: Date) => {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.round(Math.abs((end.getTime() - start.getTime()) / oneDay)) + 1;
};

export const calculateFinancialStatement = (
    month: number, // 0-11
    year: number,
    entries: FinancialEntry[],
    events: DayEvent[] // Needed to cross-reference Vacation ranges
): FinancialReport => {
    const report: FinancialReport = {
        baseSalary: 0,
        netSalary: 0,
        deductions: { vacationDaysAmount: 0, advances: 0 },
        income: { vacationReceived: 0, thirteenth: 0, allowance: 0, pis: 0, others: 0 },
        totalGross: 0,
        totalNet: 0,
        details: { vacationDaysCount: 0 }
    };

    // 1. Find Base Salary
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);

    const salaryEntry = entries.find(e => {
        if (e.type !== 'Salary') return false;
        const entryStart = new Date(e.date + 'T12:00:00');
        // If it started before or during this month
        if (entryStart > monthEnd) return false;
        // If it ended, ensure it ended after this month started
        if (e.endDate) {
            const entryEnd = new Date(e.endDate + 'T12:00:00');
            if (entryEnd < monthStart) return false;
        }
        return true;
    });

    if (salaryEntry) {
        report.baseSalary = salaryEntry.amount;
    }

    const dailyRate = report.baseSalary > 0 ? report.baseSalary / 30 : 0;

    // 2. Process Vacation (The Complex Part)
    const vacationEntries = entries.filter(e => e.type === 'Vacation');
    
    vacationEntries.forEach(vac => {
        if (!vac.date || !vac.endDate) return;
        
        const vStart = new Date(vac.date + 'T12:00:00');
        const vEnd = new Date(vac.endDate + 'T12:00:00');
        const startDay = vStart.getDate();
        
        const isStartMonth = vStart.getMonth() === month && vStart.getFullYear() === year;
        
        // RULE: Day 10 Exception
        if (startDay < 10) {
            if (isStartMonth) {
                const totalDays = countDays(vStart, vEnd);
                const deduction = totalDays * dailyRate;
                
                report.deductions.vacationDaysAmount += deduction;
                report.details.vacationDaysCount += totalDays;
                report.income.vacationReceived += vac.amount;
            }
        } else {
            // Standard Proportional
            const overlapStart = vStart > monthStart ? vStart : monthStart;
            const overlapEnd = vEnd < monthEnd ? vEnd : monthEnd;

            if (overlapStart <= overlapEnd) {
                const daysInThisMonth = countDays(overlapStart, overlapEnd);
                const deduction = daysInThisMonth * dailyRate;

                report.deductions.vacationDaysAmount += deduction;
                report.details.vacationDaysCount += daysInThisMonth;

                if (isStartMonth) {
                     report.income.vacationReceived += vac.amount;
                }
            }
        }
    });

    // 3. Process Advances & Others
    const otherEntries = entries.filter(e => {
        const eDate = new Date(e.date + 'T12:00:00');
        return eDate.getMonth() === month && eDate.getFullYear() === year;
    });

    otherEntries.forEach(e => {
        if (e.type === 'Advance') {
            report.deductions.advances += e.amount;
        } else if (e.type === '13th') {
            report.income.thirteenth += e.amount;
        } else if (e.type === 'Allowance') {
            report.income.allowance += e.amount;
        } else if (e.type === 'PIS') {
            report.income.pis += e.amount;
        } else if (e.type === 'Other') {
            if (e.deductFromSalary) {
                report.deductions.advances += e.amount;
            } else {
                report.income.others += e.amount;
            }
        }
    });

    // 4. Final Calculations
    report.netSalary = Math.max(0, report.baseSalary - report.deductions.vacationDaysAmount - report.deductions.advances);
    
    // Total Available (Net)
    report.totalNet = report.netSalary + report.income.vacationReceived + report.income.thirteenth + report.income.allowance + report.income.pis + report.income.others;

    // Total Gross
    const adjustedSalary = Math.max(0, report.baseSalary - report.deductions.vacationDaysAmount);
    report.totalGross = adjustedSalary + report.income.vacationReceived + report.income.thirteenth + report.income.allowance + report.income.pis + report.income.others;

    return report;
};

// NEW: Aggregate logic for Annual/Custom Range
export const calculateAggregatedFinancials = (
    startMonth: number, 
    startYear: number, 
    endMonth: number, 
    endYear: number,
    entries: FinancialEntry[],
    events: DayEvent[]
): AggregatedFinancialReport => {
    
    const aggregated: AggregatedFinancialReport = {
        total: {
            baseSalary: 0,
            netSalary: 0,
            deductions: { vacationDaysAmount: 0, advances: 0 },
            income: { vacationReceived: 0, thirteenth: 0, allowance: 0, pis: 0, others: 0 },
            totalGross: 0,
            totalNet: 0,
            details: { vacationDaysCount: 0 }
        },
        breakdown: []
    };

    let currentM = startMonth;
    let currentY = startYear;

    // Loop until we pass the end date
    while (currentY < endYear || (currentY === endYear && currentM <= endMonth)) {
        
        const monthlyReport = calculateFinancialStatement(currentM, currentY, entries, events);
        
        // Add to breakdown only if there's any financial activity
        if (monthlyReport.totalGross > 0 || monthlyReport.baseSalary > 0) {
            aggregated.breakdown.push({
                month: currentM,
                year: currentY,
                report: monthlyReport
            });

            // Sum to Total
            aggregated.total.baseSalary += monthlyReport.baseSalary;
            aggregated.total.netSalary += monthlyReport.netSalary;
            aggregated.total.deductions.vacationDaysAmount += monthlyReport.deductions.vacationDaysAmount;
            aggregated.total.deductions.advances += monthlyReport.deductions.advances;
            aggregated.total.income.vacationReceived += monthlyReport.income.vacationReceived;
            aggregated.total.income.thirteenth += monthlyReport.income.thirteenth;
            aggregated.total.income.allowance += monthlyReport.income.allowance;
            aggregated.total.income.pis += monthlyReport.income.pis;
            aggregated.total.income.others += monthlyReport.income.others;
            aggregated.total.totalGross += monthlyReport.totalGross;
            aggregated.total.totalNet += monthlyReport.totalNet;
            aggregated.total.details.vacationDaysCount += monthlyReport.details.vacationDaysCount;
        }

        // Increment Month
        currentM++;
        if (currentM > 11) {
            currentM = 0;
            currentY++;
        }
    }

    return aggregated;
};