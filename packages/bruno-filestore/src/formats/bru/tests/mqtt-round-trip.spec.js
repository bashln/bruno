const { parseBruRequest, stringifyBruRequest } = require('../index');

const mqttBru = `meta {
  name: mqtt-sample
  type: mqtt
  seq: 2
}

mqtt {
  url: mqtt://broker.hivemq.com:1883
  clientId: bruno-test
  mqttVersion: 5.0
  keepAlive: 60
  cleanSession: true
  connectTimeout: 30000
  username: user
  password: pass
  ssl: false
  rejectUnauthorized: true
  topic: sensor/temp
  qos: 1
  retain: false
  payloadType: json
}

mqtt:subscription {
  topic: sensor/#
  qos: 1
  enabled: true
}

mqtt:subscription {
  topic: alerts/+
  qos: 2
  enabled: false
}

body:mqtt {
  {
    "value": 23.5
  }
}
`;

describe('bru mqtt request', () => {
  it('parses a .bru mqtt request into the mqtt-request shape', () => {
    const parsed = parseBruRequest(mqttBru);

    expect(parsed.type).toBe('mqtt-request');
    expect(parsed.name).toBe('mqtt-sample');
    expect(parsed.seq).toBe(2);
    expect(parsed.request.url).toBe('mqtt://broker.hivemq.com:1883');
    expect(parsed.request.publish).toEqual({
      topic: 'sensor/temp',
      qos: 1,
      retain: false,
      payload: {
        type: 'json',
        content: '{\n  "value": 23.5\n}'
      }
    });
    expect(parsed.request.subscriptions).toEqual([
      { topic: 'sensor/#', qos: 1, enabled: true },
      { topic: 'alerts/+', qos: 2, enabled: false }
    ]);
    expect(parsed.request.settings).toMatchObject({
      clientId: 'bruno-test',
      mqttVersion: '5.0',
      keepAlive: 60,
      cleanSession: true,
      connectTimeout: 30000,
      username: 'user',
      password: 'pass',
      ssl: {
        enabled: false,
        rejectUnauthorized: true,
        caCert: null,
        clientCert: null,
        clientKey: null
      },
      v5Properties: null
    });
  });

  it('round-trips a mqtt-request through stringify and parse', () => {
    const parsed = parseBruRequest(mqttBru);
    const serialized = stringifyBruRequest(parsed);
    const reparsed = parseBruRequest(serialized);

    expect(reparsed.request.url).toEqual(parsed.request.url);
    expect(reparsed.request.publish).toEqual(parsed.request.publish);
    expect(reparsed.request.subscriptions).toEqual(parsed.request.subscriptions);
    expect(reparsed.request.settings).toEqual(parsed.request.settings);
  });

  it('defaults missing values when parsing a minimal mqtt block', () => {
    const minimal = `meta {
  name: minimal
  type: mqtt
  seq: 1
}

mqtt {
  url: mqtt://localhost:1883
}
`;

    const parsed = parseBruRequest(minimal);

    expect(parsed.type).toBe('mqtt-request');
    expect(parsed.request.url).toBe('mqtt://localhost:1883');
    expect(parsed.request.publish).toEqual({
      topic: '',
      qos: 0,
      retain: false,
      payload: { type: 'json', content: '' }
    });
    expect(parsed.request.subscriptions).toEqual([]);
    expect(parsed.request.settings).toMatchObject({
      mqttVersion: '5.0',
      keepAlive: 60,
      cleanSession: true,
      connectTimeout: 30000,
      username: null,
      password: null
    });
  });
});
