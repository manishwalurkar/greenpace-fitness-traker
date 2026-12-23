/**
 * Unit conversion and formatting utilities.
 * All data is stored canonically in metric (kg, cm, ml) and converted cleanly at display time.
 */

import type { UnitSystem } from '../types/fitness';

const KG_TO_LB = 2.20462262;
const ML_TO_OZ = 0.033814;
const CM_TO_IN = 0.393701;

export function kgToDisplay(kg: number, units: UnitSystem): number {
  return units === 'imperial' ? Math.round(kg * KG_TO_LB * 10) / 10 : Math.round(kg * 10) / 10;
}

export function displayToKg(value: number, units: UnitSystem): number {
  return units === 'imperial' ? Math.round((value / KG_TO_LB) * 10) / 10 : Math.round(value * 10) / 10;
}

export function formatWeight(kg: number, units: UnitSystem): string {
  const val = kgToDisplay(kg, units);
  return `${val.toFixed(1)} ${units === 'imperial' ? 'lb' : 'kg'}`;
}

export function weightUnitLabel(units: UnitSystem): string {
  return units === 'imperial' ? 'lb' : 'kg';
}

export function mlToDisplay(ml: number, units: UnitSystem): number {
  return units === 'imperial' ? Math.round(ml * ML_TO_OZ) : Math.round(ml);
}

export function displayToMl(value: number, units: UnitSystem): number {
  return units === 'imperial' ? Math.round(value / ML_TO_OZ) : Math.round(value);
}

export function formatWater(ml: number, units: UnitSystem): string {
  if (units === 'imperial') {
    return `${mlToDisplay(ml, units)} oz`;
  }
  if (ml >= 1000) {
    return `${(ml / 1000).toFixed(1)} L`;
  }
  return `${Math.round(ml)} ml`;
}

export function waterUnitLabel(units: UnitSystem): string {
  return units === 'imperial' ? 'oz' : 'ml';
}

export function formatHeight(cm: number, units: UnitSystem): string {
  if (units === 'imperial') {
    const totalInches = Math.round(cm * CM_TO_IN);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${feet}' ${inches}"`;
  }
  return `${Math.round(cm)} cm`;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm * CM_TO_IN);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) / CM_TO_IN);
}
