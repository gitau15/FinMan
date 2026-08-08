import { describe, it, expect } from 'vitest';
import { carGate, type CarGateState } from '../carGate';
import { DEFAULT_CONFIG } from '../../config/defaultConfig';

const passing: CarGateState = {
  emergencyBalance: 2000,
  businessLaunched: true,
  carSaved: 11000,
  carMode: 'full',
  avgIncome: 800,
  businessNotDraining: true,
};

describe('carGate — §5.4 combinations', () => {
  it('passes when all five conditions hold', () => {
    const r = carGate(passing, DEFAULT_CONFIG);
    expect(r.pass).toBe(true);
    expect(r.passed).toBe(5);
  });

  it('fails when emergency fund is short', () => {
    const r = carGate({ ...passing, emergencyBalance: 1999 }, DEFAULT_CONFIG);
    expect(r.pass).toBe(false);
    expect(r.criteria.find((c) => c.id === 'emergency')!.pass).toBe(false);
  });

  it('fails when the car fund is below the full target', () => {
    const r = carGate({ ...passing, carSaved: 10999 }, DEFAULT_CONFIG);
    expect(r.criteria.find((c) => c.id === 'carFund')!.pass).toBe(false);
  });

  it('uses the alt target (8,000) when carMode is alt', () => {
    const r = carGate({ ...passing, carMode: 'alt', carSaved: 8000 }, DEFAULT_CONFIG);
    expect(r.carRequired).toBe(8000);
    expect(r.criteria.find((c) => c.id === 'carFund')!.pass).toBe(true);
  });

  it('fails when 4-week average income is below 750', () => {
    const r = carGate({ ...passing, avgIncome: 749 }, DEFAULT_CONFIG);
    expect(r.criteria.find((c) => c.id === 'avgIncome')!.pass).toBe(false);
  });

  it('fails without the manual attestation', () => {
    const r = carGate({ ...passing, businessNotDraining: false }, DEFAULT_CONFIG);
    expect(r.criteria.find((c) => c.id === 'attestation')!.pass).toBe(false);
  });

  it('recommends the December path when car fund ≥ 6,500', () => {
    expect(carGate({ ...passing, carSaved: 6500 }, DEFAULT_CONFIG).recommendation).toBe('dec');
    expect(carGate({ ...passing, carSaved: 6499 }, DEFAULT_CONFIG).recommendation).toBe('april');
  });
});
