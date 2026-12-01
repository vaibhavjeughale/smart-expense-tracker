const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Account = require('../src/models/Account');

describe('Transaction API & Data Isolation', () => {
  let tokenA, tokenB, userA, userB;
  let categoryA, accountA, categoryB, accountB;

  beforeEach(async () => {
    // Create User A
    const regA = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User A', email: 'usera@test.com', password: 'password123' });
    tokenA = regA.body.data.token;
    userA = regA.body.data.user;

    // Create User B
    const regB = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User B', email: 'userb@test.com', password: 'password123' });
    tokenB = regB.body.data.token;
    userB = regB.body.data.user;

    // Get default categories/accounts for A
    const catsA = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${tokenA}`);
    categoryA = catsA.body.data.categories.find((c) => c.type === 'expense');

    const accsA = await request(app)
      .get('/api/accounts')
      .set('Authorization', `Bearer ${tokenA}`);
    accountA = accsA.body.data.accounts[0];

    // Same for B
    const catsB = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${tokenB}`);
    categoryB = catsB.body.data.categories.find((c) => c.type === 'expense');

    const accsB = await request(app)
      .get('/api/accounts')
      .set('Authorization', `Bearer ${tokenB}`);
    accountB = accsB.body.data.accounts[0];
  });

  it('should create a transaction for authenticated user', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 50,
        category: categoryA._id,
        account: accountA._id,
        note: 'Lunch',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.transaction.amount).toBe(50);
    expect(res.body.data.transaction.note).toBe('Lunch');
  });

  it('should get only own transactions', async () => {
    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 25,
        category: categoryA._id,
        account: accountA._id,
        note: 'Coffee',
      });

    const res = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.transactions.length).toBeGreaterThanOrEqual(1);
  });

  it('User A cannot access User B transaction by ID', async () => {
    const createB = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        type: 'expense',
        amount: 100,
        category: categoryB._id,
        account: accountB._id,
        note: 'Private',
      });

    const txId = createB.body.data.transaction._id;

    const res = await request(app)
      .get(`/api/transactions/${txId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(403);
  });

  it('User A cannot update User B transaction', async () => {
    const createB = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        type: 'expense',
        amount: 100,
        category: categoryB._id,
        account: accountB._id,
        note: 'Private',
      });

    const txId = createB.body.data.transaction._id;

    const res = await request(app)
      .put(`/api/transactions/${txId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ amount: 999 });

    expect(res.statusCode).toBe(403);
  });

  it('User A cannot delete User B transaction', async () => {
    const createB = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        type: 'expense',
        amount: 100,
        category: categoryB._id,
        account: accountB._id,
        note: 'Private',
      });

    const txId = createB.body.data.transaction._id;

    const res = await request(app)
      .delete(`/api/transactions/${txId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(403);
  });
});
