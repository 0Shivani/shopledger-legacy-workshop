'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

test('CURRENT BEHAVIOUR: order pricing applies the HSN slab and discounts taxable value before GST', function () {
  var items = [
    { id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 1 }
  ];

  assert.deepEqual(pricing.computeTotals(items, 'WELCOME'), {
    subtotal: 100,
    discount: 5,
    taxable: 95,
    tax: 4.75,
    cgst: 2.38,
    sgst: 2.37,
    total: 99.75,
    lines: [{
      id: 1,
      name: 'Rice',
      hsn: '1006',
      gstPercent: 5,
      gross: 100,
      discount: 5,
      taxable: 95,
      tax: 4.75,
      net: 99.75
    }]
  });
});

test('invoice figures match order pricing for HSN GST and coupon discount', function () {
  var order = {
    id: 1001,
    items: [
      { id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 1 }
    ],
    coupon: 'WELCOME',
    total: 99.75
  };

  assert.deepEqual(invoice.computeInvoiceFigures(order), {
    subtotal: 100,
    discount: 5,
    tax: 4.75,
    cgst: 2.38,
    sgst: 2.37,
    total: 99.75,
    rows: [{
      name: 'Rice',
      sku: 'RICE-1',
      hsn: '1006',
      qty: 1,
      price: 100,
      gstPercent: 5,
      line: 100,
      lineTax: 4.75
    }]
  });
});

test('invoice uses the same HSN GST and coupon calculation as the billed order', function () {
  var order = {
    id: 1009,
    items: [
      { id: 1, name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1 }
    ],
    coupon: 'WELCOME',
    subtotal: 640,
    discount: 32,
    tax: 30.4,
    total: 638.4
  };

  assert.deepEqual(invoice.computeInvoiceFigures(order), {
    subtotal: 640,
    discount: 32,
    tax: 30.4,
    cgst: 15.2,
    sgst: 15.2,
    total: 638.4,
    rows: [{
      name: 'Indrayani Basmati Rice 5kg',
      sku: 'GRN-001',
      hsn: '1006',
      qty: 1,
      price: 640,
      gstPercent: 5,
      line: 640,
      lineTax: 30.4
    }]
  });
});

test('rendered invoice shows the billed GST and total without a false ledger mismatch notice', function () {
  var html = invoice.render({
    id: 1001,
    items: [{ name: 'Rice', hsn: '1006', price: 100, qty: 1 }],
    coupon: 'WELCOME',
    total: 99.75
  });

  assert.match(html, /GST Amt<\/th>/);
  assert.match(html, /<td class="r">5%<\/td>/);
  assert.match(html, /₹4\.75/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹99\.75/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
