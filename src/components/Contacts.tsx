import React, { useState } from 'react';
import '../styles/Contacts.css';

type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

interface FormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
  botcheck: boolean;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

interface SocialLink {
  name: string;
  href: string;
  ariaLabel: string;
  icon: React.ReactNode;
}

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const WEB3FORMS_ACCESS_KEY =
  import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || 'YOUR_WEB3FORMS_ACCESS_KEY_HERE';

const DIRECT_EMAIL = 'jouaqinbilly.work@gmail.com';

const INITIAL_VALUES: FormValues = {
  name: '',
  email: '',
  subject: '',
  message: '',
  botcheck: false,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/billy-ibrahim-jouaqin',
    ariaLabel: 'Connect with Billy on LinkedIn (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6ZM2 9h4v12H2V9Zm2-3a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/imjustbill__',
    ariaLabel: 'Follow Billy on Instagram (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    href: 'https://github.com/imjustb1ll',
    ariaLabel: 'View Billy’s repositories on GitHub (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  // {
  //   name: 'TurboSquid',
  //   href: 'https://www.turbosquid.com/Search/Artists/your-handle',
  //   ariaLabel: 'Explore Billy’s 3D models on TurboSquid (opens in a new tab)',
  //   icon: (
  //     <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
  //       <path
  //         d="M12 2.5 20.5 7.25v9.5L12 21.5l-8.5-4.75v-9.5L12 2.5Z"
  //         stroke="currentColor"
  //         strokeWidth="1.5"
  //         strokeLinejoin="round"
  //       />
  //       <path
  //         d="M12 12 20.5 7.25M12 12v9.5M12 12 3.5 7.25"
  //         stroke="currentColor"
  //         strokeWidth="1.5"
  //         strokeLinejoin="round"
  //       />
  //     </svg>
  //   ),
  // },
];

export const Contacts: React.FC = () => {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<keyof FormErrors, boolean>>({
    name: false,
    email: false,
    subject: false,
    message: false,
  });
  const [status, setStatus] = useState<FormStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const validate = (fields: FormValues): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!fields.name.trim()) {
      nextErrors.name = 'Please enter your name.';
    } else if (fields.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }

    if (!fields.email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_REGEX.test(fields.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!fields.subject.trim()) {
      nextErrors.subject = 'Please add a subject line.';
    }

    if (!fields.message.trim()) {
      nextErrors.message = 'Please write a short message.';
    } else if (fields.message.trim().length < 10) {
      nextErrors.message = 'Message should be at least 10 characters.';
    }

    return nextErrors;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    const updated = { ...values, [name]: value };
    setValues(updated);

    if (touched[name as keyof FormErrors]) {
      setErrors(validate(updated));
    }
    if (status === 'error' || status === 'success') {
      setStatus('idle');
      setStatusMessage('');
    }
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const fieldName = e.target.name as keyof FormErrors;
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    setErrors(validate(values));
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DIRECT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (values.botcheck) {
      return;
    }

    const validationErrors = validate(values);
    setErrors(validationErrors);
    setTouched({
      name: true,
      email: true,
      subject: true,
      message: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      setStatus('error');
      setStatusMessage('Please fix the highlighted fields before sending.');
      return;
    }

    if (
      !WEB3FORMS_ACCESS_KEY ||
      WEB3FORMS_ACCESS_KEY === 'YOUR_WEB3FORMS_ACCESS_KEY_HERE'
    ) {
      setStatus('error');
      setStatusMessage(
        'Form endpoint is not configured yet. Add your Web3Forms access key in Contact.tsx.'
      );
      return;
    }

    setStatus('submitting');
    setStatusMessage('');

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          from_name: 'Portfolio Contact Form',
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
          botcheck: values.botcheck,
        }),
      });

      const result: { success?: boolean; message?: string } = await response.json();

      if (response.ok && result.success) {
        setStatus('success');
        setStatusMessage(
          'Message sent. Thanks for reaching out—I will get back to you soon.'
        );
        setValues(INITIAL_VALUES);
        setErrors({});
        setTouched({
          name: false,
          email: false,
          subject: false,
          message: false,
        });
      } else {
        setStatus('error');
        setStatusMessage(
          result.message || 'Unable to send your message right now. Please try again.'
        );
      }
    } catch {
      setStatus('error');
      setStatusMessage(
        'Network error while sending your message. Please check your connection or email me directly.'
      );
    }
  };

  const isSubmitting = status === 'submitting';

  return (
    <section
      id="contact"
      className="contact"
      aria-labelledby="contact-heading"
    >
      <div className="contact__container">
        <div className="contact__composition">
          {/* Left column: narrative */}
          <div className="contact__narrative">
            <div className="contact__narrative-top">
              <h2 id="contact-heading" className="contact__headline">
                Let's build
                <br />
                <span className="contact__headline-accent">something</span>
                <br />
                together.
              </h2>

              <p className="contact__lede">
                You bring the idea. I'll bring the code, the pixels, and the 3D
                models. We'll figure out the rest together.
              </p>
            </div>

            <div className="contact__narrative-bottom">
              <div className="contact__direct">
                <span className="contact__kicker">Email</span>
                <div className="contact__direct-row">
                  <a
                    href={`mailto:${DIRECT_EMAIL}`}
                    className="contact__direct-email"
                  >
                    {DIRECT_EMAIL}
                  </a>
                  <button
                    type="button"
                    className="contact__copy-btn"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address to clipboard"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                {/* <p className="contact__response-note">
                  I reply within 24 hours. No pitch decks required.
                </p> */}
              </div>

              <div className="contact__socials">
                <span className="contact__kicker">Social Media</span>
                <ul className="contact__socials-list" role="list">
                  {SOCIAL_LINKS.map((social) => (
                    <li key={social.name}>
                      <a
                        href={social.href}
                        className="contact__social-link"
                        aria-label={social.ariaLabel}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {social.icon}
                        <span>{social.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right column: form */}
          <div className="contact__form-panel">
            <div className="contact__form-header">
              <span className="contact__kicker contact__kicker--gold">
                Start here
              </span>
              <p className="contact__form-intro">
                Tell me what you're thinking. The more context, the better.
              </p>
            </div>

            <form
              className="contact__form"
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isSubmitting}
            >
              <input
                type="checkbox"
                name="botcheck"
                checked={values.botcheck}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, botcheck: e.target.checked }))
                }
                className="contact__honeypot"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              <div className="contact__form-section">

                <div className="contact__field">
                  <label htmlFor="contact-name" className="contact__label">
                    Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    value={values.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(touched.name && errors.name)}
                    aria-describedby={
                      touched.name && errors.name ? 'contact-name-error' : undefined
                    }
                    className={`contact__input ${touched.name && errors.name ? 'is-invalid' : ''}`}
                  />
                  {touched.name && errors.name && (
                    <span id="contact-name-error" className="contact__field-error" role="alert">
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="contact__field">
                  <label htmlFor="contact-email" className="contact__label">
                    Email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(touched.email && errors.email)}
                    aria-describedby={
                      touched.email && errors.email ? 'contact-email-error' : undefined
                    }
                    className={`contact__input ${touched.email && errors.email ? 'is-invalid' : ''}`}
                  />
                  {touched.email && errors.email && (
                    <span id="contact-email-error" className="contact__field-error" role="alert">
                      {errors.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="contact__form-section">

                <div className="contact__field">
                  <label htmlFor="contact-subject" className="contact__label">
                    Subject <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    placeholder="A project, a collaboration, or a hello"
                    value={values.subject}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(touched.subject && errors.subject)}
                    aria-describedby={
                      touched.subject && errors.subject
                        ? 'contact-subject-error'
                        : undefined
                    }
                    className={`contact__input ${touched.subject && errors.subject ? 'is-invalid' : ''}`}
                  />
                  {touched.subject && errors.subject && (
                    <span id="contact-subject-error" className="contact__field-error" role="alert">
                      {errors.subject}
                    </span>
                  )}
                </div>

                <div className="contact__field">
                  <label htmlFor="contact-message" className="contact__label">
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    placeholder="Tell me about the project, the goals, the timeline&mdash;or just say hi."
                    value={values.message}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(touched.message && errors.message)}
                    aria-describedby={
                      touched.message && errors.message
                        ? 'contact-message-error'
                        : undefined
                    }
                    className={`contact__textarea ${touched.message && errors.message ? 'is-invalid' : ''}`}
                  />
                  {touched.message && errors.message && (
                    <span id="contact-message-error" className="contact__field-error" role="alert">
                      {errors.message}
                    </span>
                  )}
                </div>
              </div>

              {status === 'success' && (
                <p className="contact__status is-success" role="status" aria-live="polite">
                  {statusMessage}
                </p>
              )}

              {status === 'error' && statusMessage && (
                <p className="contact__status is-error" role="alert" aria-live="assertive">
                  {statusMessage}
                </p>
              )}

              <button
                type="submit"
                className="contact__submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="contact__spinner" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <span>Send it over</span>
                    <svg
                      className="contact__submit-icon"
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 10h12m0 0-4.5-4.5M16 10l-4.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contacts;