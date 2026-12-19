const PRICE_RWF = 20000;

export function SchoolPortal() {
  return `
    <section class="school-portal">
      <div class="school-hero">
        <span class="school-eyebrow">SCILAB FOR RWANDAN SCHOOLS</span>
        <h1>One science platform. Two ways to learn.</h1>
        <p>Schools can begin with SciLab Free and activate the full school laboratory when they are ready.</p>
        <div class="school-price"><strong>${PRICE_RWF.toLocaleString('en-US')} FRW</strong><span>/ school / month</span></div>
      </div>
      <div class="school-plans">
        <article class="school-plan">
          <span class="school-plan-tag free">ALWAYS AVAILABLE</span>
          <h2>SciLab Free</h2><p class="school-plan-price">0 FRW</p>
          <ul><li>Core Physics, Chemistry and Biology learning pages</li><li>Available introductory simulations</li><li>Can be used without a paid school licence</li></ul>
          <span class="school-plan-note">No payment required</span>
        </article>
        <article class="school-plan premium">
          <span class="school-plan-tag paid">SCHOOL PREMIUM</span>
          <h2>SciLab Premium</h2><p class="school-plan-price">20,000 <small>FRW / month</small></p>
          <ul><li>Premium 3D virtual laboratory</li><li>Advanced school experiment activities</li><li>School licence and access management</li><li>Premium learning features as they are released</li></ul>
          <span class="school-plan-note">30-day access after payment is verified</span>
        </article>
      </div>
      <div class="school-portal-grid">
        <form class="school-card" id="school-register-form">
          <span class="school-section-label">GET STARTED</span><h2>Register your school</h2>
          <p>Use official school contact details. Do not enter a student's personal information.</p>
          <label>School name<input name="schoolName" required maxlength="140" placeholder="e.g. E.S. ..." /></label>
          <label>District<input name="district" required maxlength="90" placeholder="District" /></label>
          <label>Official school email<input name="email" type="email" required maxlength="160" placeholder="school@example.rw" /></label>
          <label>School contact name<input name="contactName" required maxlength="100" placeholder="Teacher or school administrator" /></label>
          <button type="submit" class="school-primary">Register school</button>
          <p class="school-form-message" id="school-register-message" role="status"></p>
        </form>
        <form class="school-card" id="school-status-form">
          <span class="school-section-label">SCHOOL ACCOUNT</span><h2>Check licence status</h2>
          <p>Enter the School ID and private access key supplied after registration.</p>
          <label>School ID<input name="schoolId" required autocomplete="off" placeholder="Your School ID" /></label>
          <label>Private access key<input name="accessKey" required autocomplete="off" placeholder="Your school access key" /></label>
          <button type="submit" class="school-secondary">Check status</button>
          <div class="school-status-result" id="school-status-result" role="status">Your licence status will appear here.</div>
        </form>
      </div>
      <form class="school-card school-payment-form" id="school-payment-form">
        <span class="school-section-label">MONTHLY RENEWAL</span><h2>Submit a payment reference</h2>
        <p>Use this after the school has paid through the official channel provided by SciLab administration. This form does not collect money.</p>
        <div class="school-payment-fields">
          <label>School ID<input name="schoolId" required autocomplete="off" placeholder="SCL-..." /></label>
          <label>Private access key<input name="accessKey" required autocomplete="off" placeholder="School access key" /></label>
          <label>Payment reference<input name="paymentReference" required maxlength="120" autocomplete="off" placeholder="Reference from official receipt" /></label>
        </div>
        <button type="submit" class="school-primary">Submit for verification</button>
        <p class="school-form-message" id="school-payment-message" role="status"></p>
      </form>
      <div class="school-payment-note"><b>How monthly activation works</b><p>After registration, the school receives its account details and payment instructions from the authorised SciLab administrator. Premium is activated only after the payment has been independently verified. If a monthly licence expires, the school returns to Free; its saved school records are retained.</p><p>Payment provider integration and secure school administration must be configured before accepting real payments.</p></div>
      <p class="school-admin-entry"><a href="#school-admin">Administrator portal</a></p>
    </section>`;
}

export function initSchoolPortal() {
  const registerForm = document.getElementById('school-register-form');
  const statusForm = document.getElementById('school-status-form');
  const registerMessage = document.getElementById('school-register-message');
  const statusResult = document.getElementById('school-status-result');
  const paymentForm = document.getElementById('school-payment-form');
  const paymentMessage = document.getElementById('school-payment-message');
  const cleanups = [];

  if (registerForm) {
    const handler = async (event) => {
      event.preventDefault();
      const button = registerForm.querySelector('button[type="submit"]');
      const data = Object.fromEntries(new FormData(registerForm).entries());
      button.disabled = true;
      registerMessage.textContent = 'Submitting school registration…';
      try {
        const response = await fetch('/api/schools/register', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Registration could not be completed.');
        registerMessage.textContent = `Registration received. Save your School ID: ${result.schoolId}. Keep your private access key secure: ${result.accessKey}`;
        registerForm.reset();
      } catch (error) {
        registerMessage.textContent = `${error.message} The secure school service may not be configured yet. No payment has been taken.`;
      } finally { button.disabled = false; }
    };
    registerForm.addEventListener('submit', handler);
    cleanups.push(() => registerForm.removeEventListener('submit', handler));
  }

  if (statusForm) {
    const handler = async (event) => {
      event.preventDefault();
      const button = statusForm.querySelector('button[type="submit"]');
      const data = Object.fromEntries(new FormData(statusForm).entries());
      button.disabled = true;
      statusResult.textContent = 'Checking licence…';
      try {
        const response = await fetch('/api/schools/status', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not check licence.');
        statusResult.textContent = result.status === 'premium'
          ? `PREMIUM ACTIVE · Valid until ${new Date(result.premiumUntil).toLocaleDateString()}`
          : 'FREE ACCESS · Your school can continue using SciLab Free.';
        if (result.status === 'premium') sessionStorage.setItem('scilabSchoolCredentials', JSON.stringify({ schoolId: data.schoolId, accessKey: data.accessKey }));
        else sessionStorage.removeItem('scilabSchoolCredentials');
      } catch (error) { statusResult.textContent = `${error.message} The secure school service may not be configured yet.`; }
      finally { button.disabled = false; }
    };
    statusForm.addEventListener('submit', handler);
    cleanups.push(() => statusForm.removeEventListener('submit', handler));
  }
  if (paymentForm) {
    const handler = async (event) => {
      event.preventDefault();
      const button = paymentForm.querySelector('button[type="submit"]');
      const data = Object.fromEntries(new FormData(paymentForm).entries());
      button.disabled = true;
      paymentMessage.textContent = 'Submitting payment reference…';
      try {
        const response = await fetch('/api/schools/payment-request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not submit payment reference.');
        paymentMessage.textContent = result.message;
        paymentForm.reset();
      } catch (error) { paymentMessage.textContent = `${error.message} No payment has been taken by SciLab.`; }
      finally { button.disabled = false; }
    };
    paymentForm.addEventListener('submit', handler);
    cleanups.push(() => paymentForm.removeEventListener('submit', handler));
  }

  return () => cleanups.forEach((cleanup) => cleanup());
}
