require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const crypto = require('crypto');
const {
  api, test, assert, assertEqual, assertStatus,
  uniqueSuffix, section, printSummary, BASE_URL,
} = require('./helpers');

const suffix = uniqueSuffix();
const PASSWORD = 'TestPass@123';

let instructor, student;
let gdSessionId;
let planPaymentId, planOrderId;

async function runSubscriptionTests() {
  console.log(`\nTesting Subscription & Credits at: ${BASE_URL}`);
  console.log(`Run suffix: ${suffix}\n`);

  // ── Setup Users & Sessions ───────────────────────────────────────────────────
  section('1. Setup Users and Paid Session');

  instructor = await test('Register & verify instructor', async () => {
    // Register
    const regRes = await api('POST', '/api/auth/register', {
      body: {
        name: 'Plan Test Instructor',
        email: `inst_plan_${suffix}@test.dev`,
        password: PASSWORD,
        role: 'instructor',
      },
    });
    assertStatus(regRes, 201, 'instructor register');
    const instructorToken = regRes.data.data.accessToken;
    const instructorId = regRes.data.data.user._id;

    // Login as Admin to verify the instructor
    const adminLogin = await api('POST', '/api/auth/login', {
      body: { email: 'admin@gdeval.dev', password: 'Demo@1234' }
    });
    assertStatus(adminLogin, 200, 'admin login');
    const adminToken = adminLogin.data.data.accessToken;

    // Approve instructor
    const verifyRes = await api('PATCH', `/api/users/${instructorId}/verify`, {
      token: adminToken
    });
    assertStatus(verifyRes, 200, 'instructor verify');

    return { token: instructorToken, id: instructorId };
  });

  student = await test('Register student', async () => {
    const regRes = await api('POST', '/api/auth/register', {
      body: {
        name: 'Plan Test Student',
        email: `stud_plan_${suffix}@test.dev`,
        password: PASSWORD,
        role: 'student',
      },
    });
    assertStatus(regRes, 201, 'student register');
    return { token: regRes.data.data.accessToken, id: regRes.data.data.user._id };
  });

  await test('Create paid GD Session', async () => {
    // We fetch an active MBA template first
    const templatesRes = await api('GET', '/api/templates', { token: instructor.token });
    assertStatus(templatesRes, 200, 'get templates');
    const templateId = templatesRes.data.data[0]._id;

    const sessionRes = await api('POST', '/api/sessions', {
      token: instructor.token,
      body: {
        title: `Paid GD Session ${suffix}`,
        description: 'Testing paid subscription bookings',
        topic: 'Is AI good?',
        sessionType: 'gd',
        templateId,
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        durationMins: 30,
        maxParticipants: 10,
        requiresPayment: true,
        price: 500,
        currency: 'INR',
      },
    });
    assertStatus(sessionRes, 201, 'create session');
    gdSessionId = sessionRes.data.data.session._id;
  });

  // ── Test Subscription Lifecycle ──────────────────────────────────────────────
  section('2. Default Subscription & Booking Restriction');

  await test('GET /api/subscriptions/me → should return 0 credits', async () => {
    const res = await api('GET', '/api/subscriptions/me', { token: student.token });
    assertStatus(res, 200, 'get subscription');
    assertEqual(res.data.data.subscription.planKey, 'free_trial', 'default planKey');
    assertEqual(res.data.data.subscription.gdCredits, 0, 'default gdCredits');
    assertEqual(res.data.data.subscription.piCredits, 0, 'default piCredits');
  });

  await test('POST /api/sessions/:id/join → should fail (402) due to no credits', async () => {
    const res = await api('POST', `/api/sessions/${gdSessionId}/join`, { token: student.token });
    assertStatus(res, 402, 'join session without credits');
  });

  // ── Purchase Plan Flow ────────────────────────────────────────────────────────
  section('3. Plan Purchase & Sync Verification');

  await test('POST /api/payments/order/plan → should create Razorpay order', async () => {
    const res = await api('POST', '/api/payments/order/plan', {
      token: student.token,
      body: { planKey: 'placement_crack' }
    });
    assertStatus(res, 201, 'create plan order');
    assert(res.data.data.orderId, 'orderId must exist');
    assertEqual(res.data.data.planName, 'Placement Crack');
    
    planPaymentId = res.data.data.paymentId;
    planOrderId = res.data.data.orderId;
  });

  await test('POST /api/payments/verify/plan → verify payment and credit subscription', async () => {
    // Generate valid Razorpay signature locally since we know RAZORPAY_KEY_SECRET
    const rzpPaymentId = 'pay_' + crypto.randomBytes(8).toString('hex');
    const signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'test_secret')
      .update(`${planOrderId}|${rzpPaymentId}`)
      .digest('hex');

    const res = await api('POST', '/api/payments/verify/plan', {
      token: student.token,
      body: {
        paymentId: planPaymentId,
        orderId: planOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: signature,
      }
    });

    assertStatus(res, 200, 'verify plan payment');
    assert(res.data.data.subscription, 'subscription must be returned');
    assertEqual(res.data.data.subscription.planKey, 'placement_crack');
    assertEqual(res.data.data.subscription.gdCredits, 8, 'provisioned 8 GD credits');
    assertEqual(res.data.data.subscription.piCredits, 1, 'provisioned 1 PI credit');
    assertEqual(res.data.data.subscription.companyIntelAccess, true, 'has companyIntelAccess');
  });

  // ── Book Session with Credit ─────────────────────────────────────────────────
  section('4. Book Session using Credits');

  await test('POST /api/sessions/:id/join → should succeed and deduct 1 GD credit', async () => {
    const res = await api('POST', `/api/sessions/${gdSessionId}/join`, { token: student.token });
    assertStatus(res, 200, 'join session with credit');

    assertEqual(res.data.data.participant.paymentMethod, 'credit', 'paymentMethod is credit');
    assertEqual(res.data.data.participant.creditTypeUsed, 'gd', 'creditTypeUsed is gd');

    // Confirm credit deducted
    const subRes = await api('GET', '/api/subscriptions/me', { token: student.token });
    assertStatus(subRes, 200, 'get subscription after join');
    assertEqual(subRes.data.data.subscription.gdCredits, 7, 'GD credits balance should be 7');
  });

  // ── Webhook Async Provisioning ───────────────────────────────────────────────
  section('5. Razorpay Webhook Asynchronous Flow');

  await test('Webhook: POST /api/payments/webhook → payment.captured event credits account', async () => {
    // 1. Create a new plan payment order first
    const orderRes = await api('POST', '/api/payments/order/plan', {
      token: student.token,
      body: { planKey: 'pro' } // Pro plan grants 12 GD credits and 2 PI credits
    });
    assertStatus(orderRes, 201, 'create webhook plan order');
    const orderId = orderRes.data.data.orderId;

    // 2. Format a Razorpay payment.captured webhook payload
    const eventBodyObj = {
      entity: 'event',
      account_id: 'acc_12345',
      event: 'payment.captured',
      created_at: Math.floor(Date.now() / 1000),
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_' + crypto.randomBytes(8).toString('hex'),
            entity: 'payment',
            amount: 114900,
            currency: 'INR',
            status: 'captured',
            order_id: orderId,
            error_description: null,
          }
        }
      }
    };

    const webhookBody = JSON.stringify(eventBodyObj);

    // 3. Generate Razorpay Webhook signature
    const webhookSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || 'test_secret')
      .update(webhookBody)
      .digest('hex');

    // 4. Dispatch webhook request
    const webhookRes = await api('POST', '/api/payments/webhook', {
      rawBody: webhookBody,
      headers: {
        'x-razorpay-signature': webhookSignature,
        'Content-Type': 'application/json',
      }
    });

    assertStatus(webhookRes, 200, 'dispatch webhook');
    assertEqual(webhookRes.data.received, true, 'webhook received response');

    // 5. Verify that Pro plan credits have accumulated (7 + 12 = 19 GD credits, 1 + 2 = 3 PI credits)
    const subRes = await api('GET', '/api/subscriptions/me', { token: student.token });
    assertStatus(subRes, 200, 'get subscription after webhook');
    assertEqual(subRes.data.data.subscription.planKey, 'pro', 'planKey is updated to pro');
    assertEqual(subRes.data.data.subscription.gdCredits, 19, 'GD credits accumulated to 19');
    assertEqual(subRes.data.data.subscription.piCredits, 3, 'PI credits accumulated to 3');
  });

  // ── Session Cancellation / Refund Flow ───────────────────────────────────────
  section('6. Refund Credits on Session Deletion');

  await test('DELETE /api/sessions/:id → cancel session and refund GD credit', async () => {
    // Instructor deletes/cancels the paid session
    const deleteRes = await api('DELETE', `/api/sessions/${gdSessionId}`, { token: instructor.token });
    assertStatus(deleteRes, 200, 'cancel/delete session');

    // Verify student's GD credits refunded (19 + 1 = 20)
    const subRes = await api('GET', '/api/subscriptions/me', { token: student.token });
    assertStatus(subRes, 200, 'get subscription after cancellation');
    assertEqual(subRes.data.data.subscription.gdCredits, 20, 'GD credits balance should be refunded to 20');
  });

  printSummary();
}

runSubscriptionTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
