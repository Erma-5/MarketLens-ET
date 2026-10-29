import { MeasurementType, MeasurementUnit } from '../types/index.js';

export interface ConversionResult {
  success: boolean;
  normalizedPrice?: number;
  normalizedUnitId?: string;
  error?: string;
}

/**
 * Normalizes an observed price for a specific product and measurement unit.
 * 
 * Rules:
 * 1. Checks that fromUnit and canonicalUnit have matching measurementType.
 * 2. Original reported price is for a specified quantity (default = 1).
 *    Price per 1 unit = price / quantity.
 * 3. Converts price per 1 unit to price per 1 canonical base unit.
 *    conversionToBase: e.g., 1 kg = 1.0, 1 g = 0.001.
 *    If 500g costs 40 ETB:
 *    price per gram = 40 / 500 = 0.08 ETB/g.
 *    price per kg (canonical) = (40 / 500) / 0.001 = 80 ETB/kg.
 *    Formula: normalizedPrice = (price / quantity) * (canonicalUnit.conversionToBase / fromUnit.conversionToBase)
 */
export function normalizePrice(
  price: number,
  quantity: number,
  fromUnit: MeasurementUnit,
  canonicalUnit: MeasurementUnit
): ConversionResult {
  if (price <= 0) {
    return { success: false, error: 'Price must be strictly greater than zero.' };
  }

  if (quantity <= 0) {
    return { success: false, error: 'Quantity must be strictly greater than zero.' };
  }

  if (fromUnit.measurementType !== canonicalUnit.measurementType) {
    return {
      success: false,
      error: `Incompatible measurement dimensions: cannot convert ${fromUnit.measurementType} (${fromUnit.symbol}) to ${canonicalUnit.measurementType} (${canonicalUnit.symbol}) without density conversion metadata.`,
    };
  }

  if (fromUnit.conversionToBase <= 0 || canonicalUnit.conversionToBase <= 0) {
    return {
      success: false,
      error: 'Invalid conversion factor in measurement units.',
    };
  }

  // Unit price in fromUnit
  const unitPrice = price / quantity;

  // Ratio from fromUnit to canonicalUnit
  // E.g. fromUnit=g (0.001), canonicalUnit=kg (1.0).
  // 1 g is 0.001 kg. So 1 kg is 1000 g. Price per kg is unitPrice * (1.0 / 0.001) = unitPrice * 1000.
  const conversionRatio = canonicalUnit.conversionToBase / fromUnit.conversionToBase;
  const normalizedPrice = Number((unitPrice * conversionRatio).toFixed(2));

  return {
    success: true,
    normalizedPrice,
    normalizedUnitId: canonicalUnit.id,
  };
}

/**
 * Checks if two units are dimensionally compatible for comparison.
 */
export function areUnitsCompatible(unitA: MeasurementUnit, unitB: MeasurementUnit): boolean {
  return unitA.measurementType === unitB.measurementType;
}
