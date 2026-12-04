import { FORMSPREE_ENDPOINT } from '../config/formspree'

export async function sendContactMessage({ name, email, subject, message }) {
  const trimmedSubject = subject.trim()

  const response = await fetch(FORMSPREE_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      name: name.trim(),
      email: email.trim(),
      subject: trimmedSubject,
      message: message.trim(),
      _subject: trimmedSubject ? `3MUrban contact: ${trimmedSubject}` : '3MUrban contact message',
      _replyto: email.trim(),
    }),
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    // Formspree normally returns JSON; a non-JSON error still fails the request.
  }

  if (!response.ok || data?.ok === false) {
    // Do not surface Formspree's internal error details to the customer.
    throw new Error('CONTACT_SEND_FAILED')
  }

  return true
}
