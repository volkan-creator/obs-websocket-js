import anyTest, {type TestFn} from 'ava';

import {makeServer, type MockServer} from './helpers/dev-server.js';
import OBSWebSocket, {type OBSEventTypes, WebSocketOpCode} from '../src/json.js';

const test = anyTest as TestFn<{
	server: MockServer;
	client: OBSWebSocket;
}>;

test.beforeEach(async t => {
	const server = await makeServer();
	const client = new OBSWebSocket();
	await client.connect(server.url);

	t.context = {
		server,
		client,
	};
});

test.afterEach(async t => {
	await t.context.client.disconnect();
	await t.context.server.teardown();
});

test('disconencted throws', async t => {
	const {client, server} = t.context;
	const eventFiredPromise = new Promise<OBSEventTypes['StudioModeStateChanged']>(resolve => {
		client.on('StudioModeStateChanged', resolve);
	});
	server.send({
		op: WebSocketOpCode.Event,
		d: {
			eventType: 'StudioModeStateChanged',
			eventIntent: 1,
			eventData: {
				studioModeEnabled: true,
			},
		},
	});

	const event = await eventFiredPromise;
	t.true(event.studioModeEnabled);
});

test('CustomEvent delivers eventData directly as JsonObject', async t => {
	const {client, server} = t.context;
	const eventFiredPromise = new Promise<OBSEventTypes['CustomEvent']>(resolve => {
		client.on('CustomEvent', resolve);
	});
	server.send({
		op: WebSocketOpCode.Event,
		d: {
			eventType: 'CustomEvent',
			eventIntent: 1,
			eventData: {
				foo: 'bar',
				count: 1,
			},
		},
	});

	const event = await eventFiredPromise;
	t.is(event.foo, 'bar');
	t.deepEqual(event, {foo: 'bar', count: 1});
});

