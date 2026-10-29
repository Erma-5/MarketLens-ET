import { normalizePrice, areUnitsCompatible } from '@marketlens/shared';
import { MeasurementType } from '@marketlens/shared';

describe('Price Validation & Unit Conversion Logic', () => {
  const kgUnit = {
    id: 'u-kg',
    name: 'Kilogram',
    symbol: 'kg',
    measurementType: MeasurementType.MASS,
    conversionToBase: 1.0,
    isActive: true,
  };

  const gramUnit = {
    id: 'u-g',
    name: 'Gram',
    symbol: 'g',
    measurementType: MeasurementType.MASS,
    conversionToBase: 0.001,
    isActive: true,
  };

  const litreUnit = {
    id: 'u-l',
    name: 'Litre',
    symbol: 'L',
    measurementType: MeasurementType.VOLUME,
    conversionToBase: 1.0,
    isActive: true,
  };

  const pieceUnit = {
    id: 'u-pc',
    name: 'Piece',
    symbol: 'piece',
    measurementType: MeasurementType.COUNT,
    conversionToBase: 1.0,
    isActive: true,
  };

  it('should correctly normalize 1 kg when reported in kg', () => {
    const result = normalizePrice(50.0, 1.0, kgUnit, kgUnit);
    expect(result.success).toBe(true);
    expect(result.normalizedPrice).toBe(50.0);
    expect(result.normalizedUnitId).toBe(kgUnit.id);
  });

  it('should correctly normalize 500g at 25 ETB to 50 ETB/kg', () => {
    // 500g costs 25 ETB => price per kg is 50 ETB
    const result = normalizePrice(25.0, 500, gramUnit, kgUnit);
    expect(result.success).toBe(true);
    expect(result.normalizedPrice).toBe(50.0);
  });

  it('should correctly normalize 2.5 kg at 125 ETB to 50 ETB/kg', () => {
    const result = normalizePrice(125.0, 2.5, kgUnit, kgUnit);
    expect(result.success).toBe(true);
    expect(result.normalizedPrice).toBe(50.0);
  });

  it('should reject non-positive prices', () => {
    const zeroResult = normalizePrice(0, 1.0, kgUnit, kgUnit);
    expect(zeroResult.success).toBe(false);
    expect(zeroResult.error).toContain('strictly greater than zero');

    const negResult = normalizePrice(-15, 1.0, kgUnit, kgUnit);
    expect(negResult.success).toBe(false);
  });

  it('should reject non-positive quantities', () => {
    const res = normalizePrice(50, 0, kgUnit, kgUnit);
    expect(res.success).toBe(false);
    expect(res.error).toContain('strictly greater than zero');
  });

  it('should reject cross-dimensional conversions (MASS to VOLUME)', () => {
    const res = normalizePrice(50.0, 1.0, kgUnit, litreUnit);
    expect(res.success).toBe(false);
    expect(res.error).toContain('Incompatible measurement dimensions');
  });

  it('should reject cross-dimensional conversions (VOLUME to COUNT)', () => {
    const res = normalizePrice(50.0, 1.0, litreUnit, pieceUnit);
    expect(res.success).toBe(false);
    expect(res.error).toContain('Incompatible measurement dimensions');
  });

  it('should correctly identify unit compatibility', () => {
    expect(areUnitsCompatible(kgUnit, gramUnit)).toBe(true);
    expect(areUnitsCompatible(kgUnit, litreUnit)).toBe(false);
    expect(areUnitsCompatible(litreUnit, pieceUnit)).toBe(false);
  });
});
