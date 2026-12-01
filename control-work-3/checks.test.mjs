import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createControlApp } from './server.mjs';

test('КР3: валидация POST, создание и работоспособность после ошибок', async () => {
  const server = createControlApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const post = body => fetch(base + '/tasks', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  try {
    for (const title of [undefined, '', '   ', 42, null]) {
      const response = await post({ title, priority: 'medium', categoryId: 1 });
      assert.equal(response.status, 400);
      assert.ok((await response.json()).error.details.title);
    }
    const malformed = await fetch(base + '/tasks', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error.code, 'INVALID_JSON');
    const response = await post({ title: ' Новая задача ', priority: 'medium', categoryId: 1 });
    assert.equal(response.status, 201);
    const { data } = await response.json();
    assert.equal(data.title, 'Новая задача');
    assert.equal(data.completed, false);
    assert.deepEqual((await (await fetch(base + `/tasks/${data.id}`)).json()).data, data);
    const selection = await (await fetch(base + '/tasks?completed=true')).json();
    assert.equal(selection.data.length, 5);
    assert.ok(selection.data.every(task => task.completed));
    assert.equal((await fetch(base + '/health')).status, 200);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
