(() => {
  const year = String(new Date().getFullYear());
  document.querySelectorAll('.year').forEach((item) => {
    item.textContent = year;
  });

  const form = document.querySelector('#inquiry-form');
  if (!form) return;

  const result = form.querySelector('#form-result');
  const emailField = form.querySelector('#email');
  const phoneField = form.querySelector('#phone');
  const dateField = form.querySelector('#date');

  if (dateField) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateField.min = `${yyyy}-${mm}-${dd}`;
  }

  const clearContactValidity = () => {
    emailField?.setCustomValidity('');
    phoneField?.setCustomValidity('');
  };

  for (const field of [emailField, phoneField]) {
    field?.addEventListener('input', clearContactValidity);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (emailField && phoneField) {
      const missingContact = !emailField.value.trim() && !phoneField.value.trim();
      const message = missingContact ? 'Bitte gib eine E-Mail-Adresse oder Telefonnummer an.' : '';
      emailField.setCustomValidity(message);
      phoneField.setCustomValidity(message);
    }

    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const subject = `Pizza Catering Anfrage – ${data.get('date')}`;
    const details = [
      `Name: ${data.get('name')}`,
      data.get('email') ? `E-Mail: ${data.get('email')}` : '',
      data.get('phone') ? `Telefon: ${data.get('phone')}` : '',
      `Wunschdatum: ${data.get('date')}`,
      `Ort: ${data.get('location')}`,
      `Gäste (ca.): ${data.get('guests')}`,
      data.get('message') ? `Wünsche / Fragen: ${data.get('message')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const mailto = `mailto:info@teigtraum-tuebingen.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(details)}`;

    if (result) {
      result.textContent =
        'Dein Mailprogramm sollte sich jetzt mit deiner vorbereiteten Anfrage öffnen. Bitte prüfe die Angaben und sende die E-Mail dort ab.';
      result.hidden = false;
    }

    window.location.href = mailto;
  });
})();
