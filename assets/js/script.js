(() => {
  const handleLegacyHomeRoutes = () => {
    const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/';
    if (normalizedPath !== '/' && normalizedPath !== '/index.html') return false;

    const queryTab = new URLSearchParams(window.location.search).get('tab')?.toLowerCase() || '';
    const hashSlug = window.location.hash.replace(/^#/, '').toLowerCase();
    const legacySlug = queryTab || hashSlug;

    if (legacySlug === 'tasting') {
      window.location.replace('pages/tasting.html');
      return true;
    }
    if (legacySlug === 'about' || legacySlug === 'about-us' || legacySlug === 'about-me') {
      window.location.replace('pages/ueber-jan.html');
      return true;
    }
    if (legacySlug === 'rezepte' || legacySlug === 'recipes') {
      window.history.replaceState(null, '', '/#pizzen');
      document.querySelector('#pizzen')?.scrollIntoView();
    } else if (legacySlug === 'catering') {
      window.history.replaceState(null, '', '/');
    }
    return false;
  };

  if (handleLegacyHomeRoutes()) return;
  window.addEventListener('hashchange', handleLegacyHomeRoutes);

  const year = String(new Date().getFullYear());
  document.querySelectorAll('.year').forEach((item) => {
    item.textContent = year;
  });

  document.querySelectorAll('.copy-email-button').forEach((button) => {
    button.addEventListener('click', async () => {
      const email = button.getAttribute('data-copy-email') || '';
      const feedback = document.querySelector('#copy-feedback');
      if (!email) return;

      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(email);
          copied = true;
        }
      } catch {
        copied = false;
      }

      if (!copied) {
        const temp = document.createElement('textarea');
        temp.value = email;
        temp.setAttribute('readonly', '');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        temp.remove();
      }

      if (feedback) {
        feedback.textContent = copied
          ? `✓ ${email} in die Zwischenablage kopiert.`
          : `E-Mail-Adresse: ${email}`;
        feedback.hidden = false;
      }
    });
  });

  const form = document.querySelector('#inquiry-form');
  if (!form) return;

  const result = form.querySelector('#form-result');
  const contactField = form.querySelector('#contact');
  const contactHint = form.querySelector('#contact-hint');
  const dateField = form.querySelector('#date');
  const locationField = form.querySelector('#location');
  const locationHint = form.querySelector('#location-hint');
  const honeypotField = form.querySelector('#honeypot_phone');
  const submitButton = form.querySelector('.submit-button');

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_REGEX = /^\+?\d{6,17}$/;
  const ZIP_ONLY_REGEX = /^\d{5}$/;
  const ZIP_AND_CITY_REGEX = /^\d{5}\s+\p{L}{2,}/u;
  const HAS_CITY_NAME_REGEX = /\p{L}{2,}/u;
  const DIGITS_ONLY_REGEX = /^\d+$/;

  const DEFAULT_CONTACT_HINT = 'Gib entweder eine E-Mail-Adresse oder eine Telefonnummer an.';
  const DEFAULT_LOCATION_HINT =
    '5-stellige PLZ wird automatisch erkannt – oder direkt die Stadt eingeben.';

  function setDateMin() {
    if (!dateField) return;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateField.min = `${yyyy}-${mm}-${dd}`;
  }
  setDateMin();

  function setHint(element, text, state = 'neutral') {
    if (!element) return;
    element.textContent = text;
    if (state === 'neutral') {
      delete element.dataset.state;
    } else {
      element.dataset.state = state;
    }
  }

  function classifyContact(rawValue) {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return {
        type: 'empty',
        value: '',
        error: 'Bitte gib eine E-Mail-Adresse oder eine Telefonnummer an.',
      };
    }

    if (EMAIL_REGEX.test(trimmed)) {
      return { type: 'email', value: trimmed, error: '' };
    }

    const embeddedEmail = trimmed.match(/[^\s@]+@[^\s@]+\.[^\s@]{2,}/);
    if (embeddedEmail) {
      return { type: 'email', value: embeddedEmail[0], error: '' };
    }

    const withoutParens = trimmed.replace(/\([^)]*\)/g, '').trim();
    const strippedPhone = withoutParens.replace(/[\s\-/().]/g, '');
    const hasLettersOrAt = /[@\p{L}]/u.test(withoutParens);
    if (!hasLettersOrAt && PHONE_REGEX.test(strippedPhone)) {
      return { type: 'phone', value: trimmed, error: '' };
    }

    return {
      type: 'invalid',
      value: trimmed,
      error:
        'Bitte gib entweder eine gültige E-Mail-Adresse (z. B. name@beispiel.de) oder eine Telefonnummer (mind. 6 Ziffern) an.',
    };
  }

  function validateContact({ showEmptyHint = false } = {}) {
    if (!contactField) return { type: 'empty', value: '', error: '' };
    const classified = classifyContact(contactField.value);
    contactField.setCustomValidity(classified.error);

    if (classified.type === 'email') {
      contactField.setAttribute('aria-invalid', 'false');
      setHint(contactHint, '✓ E-Mail-Adresse erkannt', 'valid');
    } else if (classified.type === 'phone') {
      contactField.setAttribute('aria-invalid', 'false');
      setHint(contactHint, '✓ Telefonnummer erkannt', 'valid');
    } else if (classified.type === 'invalid') {
      contactField.setAttribute('aria-invalid', 'true');
      setHint(contactHint, classified.error, 'error');
    } else if (showEmptyHint) {
      contactField.setAttribute('aria-invalid', 'true');
      setHint(contactHint, classified.error, 'error');
    } else {
      contactField.setAttribute('aria-invalid', 'false');
      setHint(contactHint, DEFAULT_CONTACT_HINT, 'neutral');
    }

    return classified;
  }

  let locationController = null;
  let lastLookedUpZip = '';
  let unknownZip = '';

  async function lookupZip(zip) {
    if (locationController) {
      locationController.abort();
    }
    locationController = new AbortController();
    const { signal } = locationController;
    lastLookedUpZip = zip;
    unknownZip = '';

    setHint(locationHint, `Suche Ort für PLZ ${zip} …`, 'neutral');

    try {
      const response = await fetch(`https://api.zippopotam.us/de/${zip}`, { signal });
      if (signal.aborted) return;

      if (response.ok) {
        const data = await response.json();
        const placeName = data.places?.[0]?.['place name'];
        if (placeName && locationField) {
          if (locationField.value.trim() === zip) {
            locationField.value = `${zip} ${placeName}`;
          }
          locationField.setCustomValidity('');
          setHint(locationHint, `✓ Ort erkannt: ${zip} ${placeName}`, 'valid');
          return;
        }
      }

      if (response.status === 404 && locationField) {
        unknownZip = zip;
        const msg = `PLZ ${zip} nicht automatisch gefunden – prüfe sie kurz oder ergänze den Ortsnamen.`;
        locationField.setCustomValidity('');
        locationField.setAttribute('aria-invalid', 'false');
        setHint(locationHint, msg, 'error');
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
    }

    if (locationField) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      setHint(locationHint, `PLZ ${zip} übernommen – ergänze bei Bedarf noch die Stadt.`, 'valid');
    }
  }

  function validateLocation({ triggerLookup = true, showEmptyHint = false } = {}) {
    if (!locationField) return false;
    const trimmed = locationField.value.trim();

    if (!trimmed) {
      unknownZip = '';
      const msg = 'Bitte gib eine 5-stellige PLZ oder den Ort der Feier an.';
      locationField.setCustomValidity(msg);
      locationField.setAttribute('aria-invalid', showEmptyHint ? 'true' : 'false');
      setHint(
        locationHint,
        showEmptyHint ? msg : DEFAULT_LOCATION_HINT,
        showEmptyHint ? 'error' : 'neutral'
      );
      return false;
    }

    if (ZIP_ONLY_REGEX.test(trimmed)) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      if (trimmed === unknownZip) {
        const msg = `PLZ ${trimmed} nicht automatisch gefunden – prüfe sie kurz oder ergänze den Ortsnamen.`;
        setHint(locationHint, msg, 'error');
        return true;
      }
      if (triggerLookup && trimmed !== lastLookedUpZip) {
        void lookupZip(trimmed);
      }
      return true;
    }

    lastLookedUpZip = '';
    unknownZip = '';
    if (locationController) {
      locationController.abort();
      locationController = null;
    }

    if (ZIP_AND_CITY_REGEX.test(trimmed)) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      setHint(locationHint, `✓ Ort erkannt: ${trimmed}`, 'valid');
      return true;
    }

    if (DIGITS_ONLY_REGEX.test(trimmed)) {
      const msg = 'Bitte gib eine vollständige 5-stellige PLZ oder den Namen der Stadt ein.';
      locationField.setCustomValidity(msg);
      locationField.setAttribute('aria-invalid', 'true');
      setHint(locationHint, msg, 'error');
      return false;
    }

    if (HAS_CITY_NAME_REGEX.test(trimmed)) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      setHint(locationHint, `✓ Stadt angegeben: ${trimmed}`, 'valid');
      return true;
    }

    const msg = 'Bitte gib eine 5-stellige PLZ oder einen gültigen Ortsnamen an.';
    locationField.setCustomValidity(msg);
    locationField.setAttribute('aria-invalid', 'true');
    setHint(locationHint, msg, 'error');
    return false;
  }

  contactField?.addEventListener('input', () => {
    validateContact();
  });
  contactField?.addEventListener('blur', () => {
    if (contactField.value.trim()) validateContact();
  });

  locationField?.addEventListener('input', () => {
    validateLocation({ triggerLookup: true });
  });
  locationField?.addEventListener('blur', () => {
    if (locationField.value.trim()) {
      validateLocation({ triggerLookup: false });
    }
  });

  function buildMailtoFallback(data, contactInfo) {
    const subject = `Pizza Catering Anfrage – ${data.get('date')}`;
    const details = [
      `Name: ${data.get('name')}`,
      contactInfo.type === 'email'
        ? `E-Mail: ${contactInfo.value}`
        : `Telefon: ${contactInfo.value}`,
      `Wunschdatum: ${data.get('date')}`,
      `Ort: ${data.get('location')}`,
      `Gäste (ca.): ${data.get('guests')}`,
      data.get('message') ? `Wünsche / Fragen: ${data.get('message')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return `mailto:info@teigtraum-tuebingen.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(details)}`;
  }

  function showFormResult(message, { isError = false, fallbackHref = '' } = {}) {
    if (!result) return;
    result.textContent = '';
    result.classList.toggle('is-error', isError);

    const textNode = document.createTextNode(message);
    result.appendChild(textNode);

    if (fallbackHref) {
      result.appendChild(document.createElement('br'));
      const link = document.createElement('a');
      link.className = 'form-result-fallback';
      link.href = fallbackHref;
      link.textContent = 'Stattdessen per E-Mail-Programm senden ↗';
      result.appendChild(link);
    }

    result.hidden = false;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (honeypotField && honeypotField.value.trim() !== '') {
      form.reset();
      setHint(contactHint, DEFAULT_CONTACT_HINT, 'neutral');
      setHint(locationHint, DEFAULT_LOCATION_HINT, 'neutral');
      showFormResult(
        'Vielen Dank! Deine Anfrage wurde entgegengenommen. Ich melde mich persönlich bei dir.'
      );
      return;
    }

    const contactInfo = validateContact({ showEmptyHint: true });
    validateLocation({ triggerLookup: false, showEmptyHint: true });

    if (!form.reportValidity()) return;

    const rawData = new FormData(form);
    const payload = new FormData();
    payload.set('name', String(rawData.get('name') || '').trim());
    payload.set('contact', contactInfo.value);
    if (contactInfo.type === 'email') {
      payload.set('email', contactInfo.value);
      payload.set('_replyto', contactInfo.value);
    } else if (contactInfo.type === 'phone') {
      payload.set('phone', contactInfo.value);
    }
    payload.set('date', String(rawData.get('date') || '').trim());
    payload.set('location', String(rawData.get('location') || '').trim());
    payload.set('guests', String(rawData.get('guests') || '').trim());

    const messageText = String(rawData.get('message') || '').trim();
    if (messageText) {
      payload.set('message', messageText);
    }
    payload.set('_subject', `Pizza Catering Anfrage – ${payload.get('date')}`);

    const originalButtonHtml = submitButton ? submitButton.innerHTML : '';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Anfrage wird gesendet …';
    }
    if (result) {
      result.hidden = true;
    }

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: payload,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Formspree error ${response.status}`);
      }

      form.reset();
      lastLookedUpZip = '';
      setDateMin();
      setHint(contactHint, DEFAULT_CONTACT_HINT, 'neutral');
      setHint(locationHint, DEFAULT_LOCATION_HINT, 'neutral');
      showFormResult(
        'Vielen Dank! Deine Anfrage ist bei mir gelandet. Ich prüfe meinen Kalender und melde mich persönlich bei dir.'
      );
    } catch {
      const fallbackHref = buildMailtoFallback(rawData, contactInfo);
      showFormResult(
        'Beim Senden gab es leider ein technisches Problem. Bitte versuche es erneut oder nutze den E-Mail-Link:',
        { isError: true, fallbackHref }
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonHtml;
      }
    }
  });
})();
