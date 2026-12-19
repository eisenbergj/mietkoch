(() => {
  const IS_EN = document.documentElement.lang.toLowerCase().startsWith('en');

  const COPY = IS_EN
    ? {
        copySuccess: (email) => `✓ Copied ${email} to clipboard.`,
        copyFallback: (email) => `Email address: ${email}`,
        defaultContactHint: 'Enter either an email address or a phone number.',
        defaultLocationHint:
          '5-digit postal code is recognized automatically – or simply type the city.',
        contactEmpty: 'Please enter an email address or a phone number.',
        contactInvalid:
          'Please enter either a valid email address (e.g. name@example.com) or a phone number (at least 6 digits).',
        contactEmailOk: '✓ Email address recognized',
        contactPhoneOk: '✓ Phone number recognized',
        zipSearching: (zip) => `Looking up town for postal code ${zip} …`,
        zipRecognized: (zip, place) => `✓ Location recognized: ${zip} ${place}`,
        zipNotFound: (zip) =>
          `Postal code ${zip} not found automatically – please double-check it or add the town name.`,
        zipFallback: (zip) => `Postal code ${zip} kept – feel free to add the town name if needed.`,
        locationEmpty: 'Please enter a 5-digit postal code or the event location.',
        locationRecognized: (val) => `✓ Location recognized: ${val}`,
        locationDigitsOnly: 'Please enter a full 5-digit postal code or the town/city name.',
        locationCityOk: (val) => `✓ City entered: ${val}`,
        locationInvalid: 'Please enter a 5-digit postal code or a valid town/city name.',
        mailSubjectPrefix: 'Pizza Catering Inquiry',
        mailName: 'Name',
        mailEmail: 'Email',
        mailPhone: 'Phone',
        mailDate: 'Preferred date',
        mailLocation: 'Location',
        mailGuests: 'Guests (approx.)',
        mailMessage: 'Requests / questions',
        mailFallbackCta: 'Send via your email app instead ↗',
        honeypotSuccess:
          'Thank you! Your inquiry has been received. I will get back to you personally.',
        submitting: 'Sending inquiry …',
        submitSuccess:
          'Thank you! Your inquiry has landed with me. I will check my calendar and get back to you personally.',
        submitError:
          'Sorry, there was a technical issue sending your inquiry. Please try again or use the email link:',
      }
    : {
        copySuccess: (email) => `✓ ${email} in die Zwischenablage kopiert.`,
        copyFallback: (email) => `E-Mail-Adresse: ${email}`,
        defaultContactHint: 'Gib entweder eine E-Mail-Adresse oder eine Telefonnummer an.',
        defaultLocationHint:
          '5-stellige PLZ wird automatisch erkannt – oder direkt die Stadt eingeben.',
        contactEmpty: 'Bitte gib eine E-Mail-Adresse oder eine Telefonnummer an.',
        contactInvalid:
          'Bitte gib entweder eine gültige E-Mail-Adresse (z. B. name@beispiel.de) oder eine Telefonnummer (mind. 6 Ziffern) an.',
        contactEmailOk: '✓ E-Mail-Adresse erkannt',
        contactPhoneOk: '✓ Telefonnummer erkannt',
        zipSearching: (zip) => `Suche Ort für PLZ ${zip} …`,
        zipRecognized: (zip, place) => `✓ Ort erkannt: ${zip} ${place}`,
        zipNotFound: (zip) =>
          `PLZ ${zip} nicht automatisch gefunden – prüfe sie kurz oder ergänze den Ortsnamen.`,
        zipFallback: (zip) => `PLZ ${zip} übernommen – ergänze bei Bedarf noch die Stadt.`,
        locationEmpty: 'Bitte gib eine 5-stellige PLZ oder den Ort der Feier an.',
        locationRecognized: (val) => `✓ Ort erkannt: ${val}`,
        locationDigitsOnly:
          'Bitte gib eine vollständige 5-stellige PLZ oder den Namen der Stadt ein.',
        locationCityOk: (val) => `✓ Stadt angegeben: ${val}`,
        locationInvalid: 'Bitte gib eine 5-stellige PLZ oder einen gültigen Ortsnamen an.',
        mailSubjectPrefix: 'Pizza Catering Anfrage',
        mailName: 'Name',
        mailEmail: 'E-Mail',
        mailPhone: 'Telefon',
        mailDate: 'Wunschdatum',
        mailLocation: 'Ort',
        mailGuests: 'Gäste (ca.)',
        mailMessage: 'Wünsche / Fragen',
        mailFallbackCta: 'Stattdessen per E-Mail-Programm senden ↗',
        honeypotSuccess:
          'Vielen Dank! Deine Anfrage wurde entgegengenommen. Ich melde mich persönlich bei dir.',
        submitting: 'Anfrage wird gesendet …',
        submitSuccess:
          'Vielen Dank! Deine Anfrage ist bei mir gelandet. Ich prüfe meinen Kalender und melde mich persönlich bei dir.',
        submitError:
          'Beim Senden gab es leider ein technisches Problem. Bitte versuche es erneut oder nutze den E-Mail-Link:',
      };

  const handleLegacyHomeRoutes = () => {
    const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const isDeRoot = normalizedPath === '/' || normalizedPath === '/index.html';
    const isEnRoot = normalizedPath === '/en' || normalizedPath === '/en/index.html';
    if (!isDeRoot && !isEnRoot) return false;

    const queryTab = new URLSearchParams(window.location.search).get('tab')?.toLowerCase() || '';
    const hashSlug = window.location.hash.replace(/^#/, '').toLowerCase();
    const legacySlug = queryTab || hashSlug;

    if (legacySlug === 'tasting') {
      window.location.replace(isEnRoot ? '/en/tasting' : 'pages/tasting.html');
      return true;
    }
    if (legacySlug === 'about' || legacySlug === 'about-us' || legacySlug === 'about-me') {
      window.location.replace(isEnRoot ? '/en/about' : 'pages/ueber-jan.html');
      return true;
    }
    if (legacySlug === 'rezepte' || legacySlug === 'recipes') {
      window.history.replaceState(null, '', isEnRoot ? '/en/#pizzen' : '/#pizzen');
      document.querySelector('#pizzen')?.scrollIntoView();
    } else if (legacySlug === 'catering') {
      window.history.replaceState(null, '', isEnRoot ? '/en/' : '/');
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
        feedback.textContent = copied ? COPY.copySuccess(email) : COPY.copyFallback(email);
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
        error: COPY.contactEmpty,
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
      error: COPY.contactInvalid,
    };
  }

  function validateContact({ showEmptyHint = false } = {}) {
    if (!contactField) return { type: 'empty', value: '', error: '' };
    const classified = classifyContact(contactField.value);
    contactField.setCustomValidity(classified.error);

    if (classified.type === 'email') {
      contactField.setAttribute('aria-invalid', 'false');
      setHint(contactHint, COPY.contactEmailOk, 'valid');
    } else if (classified.type === 'phone') {
      contactField.setAttribute('aria-invalid', 'false');
      setHint(contactHint, COPY.contactPhoneOk, 'valid');
    } else if (classified.type === 'invalid') {
      contactField.setAttribute('aria-invalid', 'true');
      setHint(contactHint, classified.error, 'error');
    } else if (showEmptyHint) {
      contactField.setAttribute('aria-invalid', 'true');
      setHint(contactHint, classified.error, 'error');
    } else {
      contactField.setAttribute('aria-invalid', 'false');
      setHint(contactHint, COPY.defaultContactHint, 'neutral');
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

    setHint(locationHint, COPY.zipSearching(zip), 'neutral');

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
          setHint(locationHint, COPY.zipRecognized(zip, placeName), 'valid');
          return;
        }
      }

      if (response.status === 404 && locationField) {
        unknownZip = zip;
        locationField.setCustomValidity('');
        locationField.setAttribute('aria-invalid', 'false');
        setHint(locationHint, COPY.zipNotFound(zip), 'error');
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
    }

    if (locationField) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      setHint(locationHint, COPY.zipFallback(zip), 'valid');
    }
  }

  function validateLocation({ triggerLookup = true, showEmptyHint = false } = {}) {
    if (!locationField) return false;
    const trimmed = locationField.value.trim();

    if (!trimmed) {
      unknownZip = '';
      locationField.setCustomValidity(COPY.locationEmpty);
      locationField.setAttribute('aria-invalid', showEmptyHint ? 'true' : 'false');
      setHint(
        locationHint,
        showEmptyHint ? COPY.locationEmpty : COPY.defaultLocationHint,
        showEmptyHint ? 'error' : 'neutral'
      );
      return false;
    }

    if (ZIP_ONLY_REGEX.test(trimmed)) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      if (trimmed === unknownZip) {
        setHint(locationHint, COPY.zipNotFound(trimmed), 'error');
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
      setHint(locationHint, COPY.locationRecognized(trimmed), 'valid');
      return true;
    }

    if (DIGITS_ONLY_REGEX.test(trimmed)) {
      locationField.setCustomValidity(COPY.locationDigitsOnly);
      locationField.setAttribute('aria-invalid', 'true');
      setHint(locationHint, COPY.locationDigitsOnly, 'error');
      return false;
    }

    if (HAS_CITY_NAME_REGEX.test(trimmed)) {
      locationField.setCustomValidity('');
      locationField.setAttribute('aria-invalid', 'false');
      setHint(locationHint, COPY.locationCityOk(trimmed), 'valid');
      return true;
    }

    locationField.setCustomValidity(COPY.locationInvalid);
    locationField.setAttribute('aria-invalid', 'true');
    setHint(locationHint, COPY.locationInvalid, 'error');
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
    const subject = `${COPY.mailSubjectPrefix} – ${data.get('date')}`;
    const details = [
      `${COPY.mailName}: ${data.get('name')}`,
      contactInfo.type === 'email'
        ? `${COPY.mailEmail}: ${contactInfo.value}`
        : `${COPY.mailPhone}: ${contactInfo.value}`,
      `${COPY.mailDate}: ${data.get('date')}`,
      `${COPY.mailLocation}: ${data.get('location')}`,
      `${COPY.mailGuests}: ${data.get('guests')}`,
      data.get('message') ? `${COPY.mailMessage}: ${data.get('message')}` : '',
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
      link.textContent = COPY.mailFallbackCta;
      result.appendChild(link);
    }

    result.hidden = false;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (honeypotField && honeypotField.value.trim() !== '') {
      form.reset();
      setHint(contactHint, COPY.defaultContactHint, 'neutral');
      setHint(locationHint, COPY.defaultLocationHint, 'neutral');
      showFormResult(COPY.honeypotSuccess);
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
    payload.set('_subject', `${COPY.mailSubjectPrefix} – ${payload.get('date')}`);

    const originalButtonHtml = submitButton ? submitButton.innerHTML : '';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = COPY.submitting;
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
      setHint(contactHint, COPY.defaultContactHint, 'neutral');
      setHint(locationHint, COPY.defaultLocationHint, 'neutral');
      showFormResult(COPY.submitSuccess);
    } catch {
      const fallbackHref = buildMailtoFallback(rawData, contactInfo);
      showFormResult(COPY.submitError, { isError: true, fallbackHref });
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonHtml;
      }
    }
  });
})();
