import { MunicipalHoliday } from "../types";

const BASE_URL = 'https://brasilapi.com.br/api';

export interface IbgeState {
  id: number;
  sigla: string;
  nome: string;
}

export interface IbgeCity {
  nome: string;
  codigo_ibge: string;
}

export const fetchStates = async (): Promise<IbgeState[]> => {
  try {
    const response = await fetch(`${BASE_URL}/ibge/uf/v1`);
    if (!response.ok) throw new Error('Failed to fetch states');
    return await response.json();
  } catch (error) {
    console.error('BrasilAPI Error:', error);
    return [];
  }
};

export const fetchCities = async (uf: string): Promise<IbgeCity[]> => {
  try {
    const response = await fetch(`${BASE_URL}/ibge/municipios/v1/${uf}`);
    if (!response.ok) throw new Error('Failed to fetch cities');
    return await response.json();
  } catch (error) {
    console.error('BrasilAPI Error:', error);
    return [];
  }
};

export const fetchHolidays = async (ibgeCode: string, year: string): Promise<MunicipalHoliday[]> => {
  try {
    const response = await fetch(`${BASE_URL}/feriados/v1/${year}/${ibgeCode}`);
    if (!response.ok) {
        if(response.status === 404) return []; // No holidays found or endpoint issue
        throw new Error('Failed to fetch holidays');
    }
    const data = await response.json();
    
    // Normalize data
    return data.map((h: any) => ({
      date: h.date,
      name: h.name,
      type: h.type
    }));
  } catch (error) {
    console.error('BrasilAPI Error:', error);
    return [];
  }
};