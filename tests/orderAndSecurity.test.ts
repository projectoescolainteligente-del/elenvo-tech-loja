import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Garante que o teste unitário HTTP não escreve encomendas fictícias no Firestore de produção
vi.hoisted(() => {
  process.env.GOOGLE_APPLICATION_CREDENTIALS = '__unit_test_isolated__';
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '';
});

import { createApp } from '../server/app';
import { formatOrderNumber, validateCreateOrderInput } from '../server/services/orderService';

describe('Validação de Encomendas e Segurança da API', () => {
  const app = createApp();

  it('aceita apenas telefone moçambicano válido e localização com mínimo de 4 caracteres', () => {
    const valid = validateCreateOrderInput({
      customerPhone: '+258 84 123 4567',
      customerLocation: 'Maputo, Polana Cimento',
      items: [{ productId: 'demo-chrono-obsidian', quantity: 1 }],
    });
    expect(valid.phone).toBe('+258841234567');

    expect(() =>
      validateCreateOrderInput({
        customerPhone: '123',
        customerLocation: 'Maputo',
        items: [{ productId: 'demo-chrono-obsidian', quantity: 1 }],
      }),
    ).toThrow(/telefone válido/);

    expect(() =>
      validateCreateOrderInput({
        customerPhone: '841234567',
        customerLocation: 'AB',
        items: [{ productId: 'demo-chrono-obsidian', quantity: 1 }],
      }),
    ).toThrow(/localização/);
  });

  it('gera referência sequencial no formato ENC-000001', () => {
    expect(formatOrderNumber(1)).toBe('ENC-000001');
    expect(formatOrderNumber(125)).toBe('ENC-000125');
  });

  it('regista encomenda via POST /api/orders e recalcula preço no servidor ignorando valores forjados', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({
        customerPhone: '84 999 8877',
        customerLocation: 'Maputo, Av. 24 de Julho nº 450',
        total: 1, // tentativa de adulterar preço no cliente
        items: [{ productId: 'demo-chrono-obsidian', quantity: 1 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.validatedByServer).toBe(true);
    expect(res.body.order.total).toBe(7450);
    expect(res.body.message).toContain('Encomenda recebida com sucesso');
  });

  it('bloqueia acesso não autenticado às rotas administrativas e imagens Drive inválidas', async () => {
    const adminRes = await request(app).get('/api/admin/me');
    expect([401, 503]).toContain(adminRes.status);

    const badDrive = await request(app).get('/api/media/drive/abc');
    expect(badDrive.status).toBe(400);

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);
  });
});
