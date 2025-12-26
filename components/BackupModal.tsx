import React, { useState } from 'react';
import { Button } from './Button';
import { X, Database, Download, Upload, Share2, AlertTriangle, FileJson, CheckCircle } from 'lucide-react';
import { createBackupData, restoreBackupData } from '../services/storage';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');

  if (!isOpen) return null;

  const handleExport = () => {
    const data = createBackupData();
    const fileName = `minha_escala_backup_${new Date().toISOString().split('T')[0]}.json`;
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // Create hidden link and click it
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const data = createBackupData();
    const fileName = `minha_escala_backup.json`;
    const jsonStr = JSON.stringify(data, null, 2);
    const file = new File([jsonStr], fileName, { type: 'application/json' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'Backup Minha Escala',
          text: 'Aqui está o backup dos meus dados do app Minha Escala.',
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      alert('Seu navegador não suporta compartilhamento de arquivos direto. Use o botão "Baixar".');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const success = restoreBackupData(json);
        if (success) {
          setImportStatus('success');
          // Reload page after short delay to reflect changes
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          setImportStatus('error');
        }
      } catch (err) {
        setImportStatus('error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-800/50 p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                <Database size={24} />
             </div>
             <div>
                <h2 className="text-lg font-bold text-white">Backup & Restore</h2>
                <p className="text-xs text-slate-400">Gerencie seus dados</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-700">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800">
          <button 
            onClick={() => setActiveTab('export')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'export' ? 'text-blue-400 border-b-2 border-blue-400 bg-slate-800/30' : 'text-slate-400 hover:text-white'}`}
          >
            Exportar (Salvar)
          </button>
          <button 
            onClick={() => setActiveTab('import')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'import' ? 'text-blue-400 border-b-2 border-blue-400 bg-slate-800/30' : 'text-slate-400 hover:text-white'}`}
          >
            Importar (Restaurar)
          </button>
        </div>

        <div className="p-6 space-y-6">
          
          {activeTab === 'export' ? (
            <div className="space-y-6 text-center animate-in slide-in-from-left-2 fade-in">
              <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto ring-1 ring-indigo-500/30">
                <Download size={40} className="text-indigo-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Salvar Dados</h3>
                <p className="text-sm text-slate-400 mt-2">
                  Crie um arquivo de segurança com todas as suas escalas, eventos e configurações.
                </p>
              </div>
              
              <div className="flex flex-col gap-3">
                <Button onClick={handleExport} className="flex items-center justify-center gap-2">
                  <Download size={18} />
                  Baixar Arquivo .JSON
                </Button>
                
                <Button variant="secondary" onClick={handleShare} className="flex items-center justify-center gap-2 border border-slate-700">
                  <Share2 size={18} />
                  Compartilhar
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 text-center animate-in slide-in-from-right-2 fade-in">
              {importStatus === 'success' ? (
                 <div className="py-8 space-y-4">
                    <CheckCircle size={60} className="text-emerald-500 mx-auto" />
                    <h3 className="text-xl font-bold text-white">Sucesso!</h3>
                    <p className="text-slate-300">Seus dados foram restaurados.<br/>O aplicativo será recarregado.</p>
                 </div>
              ) : (
                <>
                  <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto ring-1 ring-amber-500/30">
                    <Upload size={40} className="text-amber-500" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Restaurar Dados</h3>
                    <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg mt-3 text-left flex gap-3">
                      <AlertTriangle className="text-amber-500 shrink-0" size={20} />
                      <p className="text-xs text-amber-200">
                        <strong>Atenção:</strong> Ao importar, todos os dados atuais serão substituídos pelos dados do arquivo.
                      </p>
                    </div>
                  </div>
                  
                  <div className="relative">
                    <input 
                      type="file" 
                      accept=".json"
                      onChange={handleImportFile}
                      className="hidden"
                      id="backup-upload"
                    />
                    <label 
                      htmlFor="backup-upload" 
                      className="flex items-center justify-center gap-2 w-full py-4 bg-slate-800 hover:bg-slate-700 border-2 border-dashed border-slate-600 hover:border-blue-500 rounded-xl cursor-pointer transition-all group"
                    >
                      <FileJson className="text-slate-400 group-hover:text-blue-400" />
                      <span className="text-slate-300 group-hover:text-white font-medium">
                        Clique para selecionar arquivo
                      </span>
                    </label>
                  </div>

                  {importStatus === 'error' && (
                    <p className="text-red-400 text-sm font-medium animate-pulse">
                      Arquivo inválido ou corrompido. Tente outro arquivo.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};