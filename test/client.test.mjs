import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { DateField } from '../dist/index.js';

test('StrictMode keeps controlled proposals and uncontrolled reset distinct', async () => {
  const dom = new JSDOM('<div id="app"></div>', { url: 'https://example.test/', pretendToBeVisual: true });
  const previous = new Map();
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true })) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  const root = createRoot(dom.window.document.getElementById('app'));
  const changes = [];
  const view = (props) => React.createElement(React.StrictMode, null,
    React.createElement('form', null,
      React.createElement('label', { htmlFor: 'date' }, 'Visit date'),
      React.createElement(DateField, { id: 'date', name: 'date', appearance: 'calendar', onValueChange: (...event) => changes.push(event), ...props })));
  try {
    await React.act(async () => root.render(view({ value: '2026-12-02' })));
    const document = dom.window.document;
    assert.equal(document.querySelectorAll('.gf-calendar').length, 1);
    await React.act(async () => document.querySelector('[data-gf-date="2026-12-03"]').click());
    assert.equal(document.querySelector('input').value, '2026-12-02');
    assert.deepEqual(changes, [['2026-12-03', 'selection']]);
    await React.act(async () => root.render(view({ value: '2026-12-03' })));
    assert.equal(document.querySelector('input').value, '2026-12-03');
    await React.act(async () => document.querySelector('form').reset());
    assert.equal(document.querySelector('input').value, '2026-12-03');
    assert.equal(changes.length, 1);
    await React.act(async () => root.render(null));
    await React.act(async () => root.render(view({ defaultValue: '2026-12-02' })));
    await React.act(async () => document.querySelector('[data-gf-date="2026-12-03"]').click());
    assert.equal(document.querySelector('input').value, '2026-12-03');
    await React.act(async () => { document.querySelector('form').reset(); await new Promise(resolve => setTimeout(resolve, 10)); });
    assert.equal(document.querySelector('input').value, '2026-12-02');
    assert.equal(changes.length, 2);
    assert.equal(new dom.window.FormData(document.querySelector('form')).get('date'), '2026-12-02');
  } finally {
    await React.act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
