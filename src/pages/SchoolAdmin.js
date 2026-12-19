export function SchoolAdmin() {
  return `
    <section class="school-admin-page">
      <div class="school-admin-hero">
        <span class="school-section-label">SCILAB INTERNAL</span>
        <h1>School licence administration</h1>
        <p>Review payment references and manage monthly Premium access.</p>
      </div>
      <form class="school-admin-auth" id="school-admin-auth">
        <label>Administrator secret
          <input id="school-admin-secret" type="password" autocomplete="off" required placeholder="Enter the server administrator secret" />
        </label>
        <button class="school-primary" type="submit">Unlock dashboard</button>
        <p id="school-admin-message" role="status"></p>
      </form>
      <div class="school-admin-content" id="school-admin-content" hidden>
        <div class="school-admin-toolbar"><h2>Pending payment requests</h2><button type="button" class="school-secondary" id="school-admin-refresh">Refresh</button></div>
        <div class="school-admin-table-wrap">
          <table class="school-admin-table">
            <thead><tr><th>School</th><th>District</th><th>Payment reference</th><th>Amount</th><th>Submitted</th><th>Decision</th></tr></thead>
            <tbody id="school-admin-rows"><tr><td colspan="6">Unlock the dashboard to load requests.</td></tr></tbody>
          </table>
        </div>
      </div>
    </section>`;
}

export function initSchoolAdmin() {
  const form = document.getElementById('school-admin-auth');
  const secretInput = document.getElementById('school-admin-secret');
  const message = document.getElementById('school-admin-message');
  const content = document.getElementById('school-admin-content');
  const rows = document.getElementById('school-admin-rows');
  const refresh = document.getElementById('school-admin-refresh');
  let secret = '';
  let stopped = false;

  const request = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: { ...(options.headers || {}), 'x-scilab-admin-secret': secret }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Administrator request failed.');
    return result;
  };

  const showEmpty = (text) => {
    rows.replaceChildren();
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = text;
    tr.appendChild(td);
    rows.appendChild(tr);
  };

  async function loadPayments() {
    if (!secret || stopped) return;
    message.textContent = 'Loading payment requests…';
    try {
      const data = await request('/api/admin/payments');
      if (stopped) return;
      rows.replaceChildren();
      if (!data.payments?.length) showEmpty('There are no pending payment requests.');
      for (const payment of data.payments || []) {
        const tr = document.createElement('tr');
        const values = [
          payment.school?.school_name || payment.school_id,
          payment.school?.district || '—',
          payment.payment_reference,
          `${Number(payment.amount_rwf).toLocaleString()} FRW`,
          payment.created_at ? new Date(payment.created_at).toLocaleString() : '—'
        ];
        for (const value of values) {
          const td = document.createElement('td');
          td.textContent = String(value);
          tr.appendChild(td);
        }
        const actions = document.createElement('td');
        actions.className = 'school-admin-actions';
        for (const [label, decision, className] of [['Approve', 'approve', 'school-primary'], ['Reject', 'reject', 'school-danger']]) {
          const button = document.createElement('button');
          button.type = 'button'; button.className = className; button.textContent = label;
          button.addEventListener('click', async () => {
            if (decision === 'approve' && !window.confirm(`Confirm that ${payment.amount_rwf} FRW has been received from ${payment.school?.school_name || payment.school_id}?`)) return;
            if (decision === 'reject' && !window.confirm('Reject this payment reference?')) return;
            button.disabled = true;
            try {
              const result = await request('/api/admin/approve-school', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ schoolId: payment.school_id, paymentReference: payment.payment_reference, decision })
              });
              message.textContent = result.premiumUntil
                ? `Premium activated until ${new Date(result.premiumUntil).toLocaleDateString()}.`
                : result.message;
              await loadPayments();
            } catch (error) { message.textContent = error.message; button.disabled = false; }
          });
          actions.appendChild(button);
        }
        tr.appendChild(actions);
        rows.appendChild(tr);
      }
      message.textContent = `${data.payments?.length || 0} pending request(s). Verify each receipt independently before approval.`;
      content.hidden = false;
    } catch (error) {
      message.textContent = error.message;
      content.hidden = true;
    }
  }

  const authHandler = async (event) => {
    event.preventDefault();
    secret = secretInput.value;
    if (!secret) return;
    await loadPayments();
    if (!content.hidden) secretInput.value = '';
  };
  const refreshHandler = () => loadPayments();
  form?.addEventListener('submit', authHandler);
  refresh?.addEventListener('click', refreshHandler);

  return () => {
    stopped = true;
    secret = '';
    form?.removeEventListener('submit', authHandler);
    refresh?.removeEventListener('click', refreshHandler);
  };
}
