import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderGst,
  getApparelGstRate,
  getHsnCode,
  isJammuKashmirAddress,
} from '../src/utils/gst.ts';

describe('GST helper', () => {
  it('assigns correct HSN codes by garment type', () => {
    assert.equal(getHsnCode('hoodie'), '6110');
    assert.equal(getHsnCode('double-zipper'), '6110');
    assert.equal(getHsnCode('acid-wash'), '6110');
    assert.equal(getHsnCode('oversized-tee'), '6109');
    assert.equal(getHsnCode('waffle-tee'), '6109');
    assert.equal(getHsnCode('tote-bag'), '4202');
  });

  it('applies Indian apparel GST slabs (5% <= 1000, 12% > 1000)', () => {
    assert.equal(getApparelGstRate(599), 5);
    assert.equal(getApparelGstRate(1000), 5);
    assert.equal(getApparelGstRate(1001), 12);
    assert.equal(getApparelGstRate(1200), 12);
  });

  it('detects J&K intra-state addresses correctly', () => {
    assert.equal(isJammuKashmirAddress('Ranibagh, Jammu 180003'), true);
    assert.equal(isJammuKashmirAddress('Srinagar, J&K'), true);
    assert.equal(isJammuKashmirAddress('190001'), true);
    assert.equal(isJammuKashmirAddress('Connaught Place, New Delhi 110001'), false);
    assert.equal(isJammuKashmirAddress('Andheri West, Mumbai 400053'), false);
  });

  it('splits CGST + SGST for Jammu orders and sums back to gross', () => {
    const gst = calculateOrderGst(
      [{ name: 'Essential 450 GSM Hoodie', garmentType: 'hoodie', quantity: 1, price: 1120 }],
      'Satwari, Jammu 180003'
    );
    assert.equal(gst.isIntraState, true);
    assert.equal(gst.igst, 0);
    assert.equal(gst.lines[0].hsn, '6110');
    assert.equal(gst.lines[0].gstRate, 12);
    assert.equal(gst.totalTaxable, 1000);
    assert.equal(gst.cgst, 60);
    assert.equal(gst.sgst, 60);
    assert.equal(Math.round((gst.totalTaxable + gst.totalTax) * 100) / 100, gst.totalGross);
  });

  it('applies IGST for inter-state orders', () => {
    const gst = calculateOrderGst(
      [{ name: 'Waffle Tee', garmentType: 'waffle-tee', quantity: 2, price: 525 }],
      'Sector 17, Chandigarh 160017'
    );
    assert.equal(gst.isIntraState, false);
    assert.equal(gst.cgst, 0);
    assert.equal(gst.sgst, 0);
    assert.equal(gst.lines[0].gstRate, 5);
    assert.equal(gst.totalTaxable, 1000);
    assert.equal(gst.igst, 50);
  });
});
