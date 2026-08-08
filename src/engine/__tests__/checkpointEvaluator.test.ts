import { describe, it, expect } from 'vitest';
import { checkpointEvaluator, type CheckpointData } from '../checkpointEvaluator';
import { carGate, type CarGateState } from '../carGate';
import { DEFAULT_CONFIG } from '../../config/defaultConfig';

function gate(overrides: Partial<CarGateState> = {}) {
  const base: CarGateState = {
    emergencyBalance: 2000,
    businessLaunched: true,
    carSaved: 11000,
    carMode: 'full',
    avgIncome: 800,
    businessNotDraining: true,
    ...overrides,
  };
  return carGate(base, DEFAULT_CONFIG);
}

const baseData: CheckpointData = {
  apartmentSaved: 1260,
  apartmentTarget: 1260,
  apartmentSecured: true,
  emergencyBalance: 2000,
  businessSaved: 2000,
  businessTarget: 2000,
  businessLaunched: true,
  businessLogWeeks: 8,
  carSaved: 11000,
  carGate: gate(),
};

describe('checkpointEvaluator — W4', () => {
  it('PASS: apartment ≥ 50% and emergency > 500', () => {
    const r = checkpointEvaluator(4, { ...baseData, apartmentSaved: 630, emergencyBalance: 600 }, DEFAULT_CONFIG);
    expect(r.status).toBe('PASS');
  });
  it('FAIL: apartment behind and emergency stalled', () => {
    const r = checkpointEvaluator(4, { ...baseData, apartmentSaved: 100, emergencyBalance: 500 }, DEFAULT_CONFIG);
    expect(r.status).toBe('FAIL');
    expect(r.remediation).toMatch(/delay the move/i);
  });
  it('AT_RISK: one of two criteria fails', () => {
    const r = checkpointEvaluator(4, { ...baseData, apartmentSaved: 100, emergencyBalance: 600 }, DEFAULT_CONFIG);
    expect(r.status).toBe('AT_RISK');
  });
});

describe('checkpointEvaluator — W8', () => {
  it('PASS with apartment secured, emergency ≥ 1000, business ≥ 50%', () => {
    const r = checkpointEvaluator(8, { ...baseData, apartmentSecured: true, emergencyBalance: 1000, businessSaved: 1000 }, DEFAULT_CONFIG);
    expect(r.status).toBe('PASS');
  });
  it('FAIL when nothing is on track', () => {
    const r = checkpointEvaluator(8, { ...baseData, apartmentSecured: false, apartmentSaved: 0, emergencyBalance: 500, businessSaved: 0 }, DEFAULT_CONFIG);
    expect(r.status).toBe('FAIL');
  });
});

describe('checkpointEvaluator — W12', () => {
  it('PASS with launch, emergency ≥ 1500, car > 0, ≥ 4 log weeks', () => {
    const r = checkpointEvaluator(12, { ...baseData, businessLaunched: true, emergencyBalance: 1500, carSaved: 100, businessLogWeeks: 4 }, DEFAULT_CONFIG);
    expect(r.status).toBe('PASS');
  });
  it('AT_RISK when business not launched but others pass', () => {
    const r = checkpointEvaluator(12, { ...baseData, businessLaunched: false, emergencyBalance: 1500, carSaved: 100, businessLogWeeks: 4 }, DEFAULT_CONFIG);
    expect(r.status).toBe('AT_RISK');
  });
});

describe('checkpointEvaluator — W16 Dec vs April', () => {
  it('Dec path when car fund ≥ 6500', () => {
    const r = checkpointEvaluator(16, { ...baseData, carSaved: 6500 }, DEFAULT_CONFIG);
    expect(r.path).toBe('dec');
    expect(r.status).toBe('PASS');
  });
  it('April path when car fund < 6500', () => {
    const r = checkpointEvaluator(16, { ...baseData, carSaved: 6499 }, DEFAULT_CONFIG);
    expect(r.path).toBe('april');
    expect(r.status).toBe('AT_RISK');
  });
});

describe('checkpointEvaluator — W21 full car gate', () => {
  it('PASS when the car gate is fully cleared', () => {
    const r = checkpointEvaluator(21, { ...baseData, carGate: gate() }, DEFAULT_CONFIG);
    expect(r.status).toBe('PASS');
  });
  it('AT_RISK when the gate is partially cleared', () => {
    const r = checkpointEvaluator(21, { ...baseData, carGate: gate({ businessNotDraining: false }) }, DEFAULT_CONFIG);
    expect(r.status).toBe('AT_RISK');
  });
});
