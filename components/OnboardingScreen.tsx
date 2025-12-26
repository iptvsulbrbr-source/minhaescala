import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Button } from './Button';
import { Input } from './Input';
import { UserCircle } from 'lucide-react';

interface OnboardingScreenProps {
  onComplete: (profile: UserProfile) => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      setError('Por favor, informe seu nome para continuar.');
      return;
    }

    onComplete({ name: name.trim() });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto ring-2 ring-blue-500/50">
            <UserCircle size={40} className="text-blue-500" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Bem-vindo ao<br />
            <span className="text-blue-500">Minha Escala</span>
          </h1>
          <p className="text-slate-400">
            Vamos configurar seu perfil para organizar seus plantões e folgas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
          <div className="space-y-2">
            <Input 
              label="Qual seu nome completo?"
              placeholder="Ex: João Silva"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              autoFocus
            />
            {error && (
              <p className="text-red-400 text-sm mt-1 animate-pulse">
                {error}
              </p>
            )}
          </div>

          <Button type="submit" fullWidth disabled={!name.trim()}>
            Começar Agora
          </Button>
        </form>
      </div>
    </div>
  );
};