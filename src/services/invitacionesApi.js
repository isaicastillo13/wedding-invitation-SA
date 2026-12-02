const API_URL = import.meta.env.VITE_INVITACIONES_API_URL

function isEnglish(language) {
  return language === 'en'
}

function t(language, key) {
  const messages = {
    missingApiUrl: isEnglish(language)
      ? 'Missing API URL configuration.'
      : 'Falta configurar la URL de la API.',
    missingToken: isEnglish(language)
      ? 'The invitation link does not include a token.'
      : 'El enlace no contiene un token de invitación.',
    missingResponses: isEnglish(language)
      ? 'Select at least one response before saving.'
      : 'Selecciona al menos una respuesta antes de guardar.',
    invalidRequest: isEnglish(language)
      ? 'Could not complete the invitation request.'
      : 'No se pudo completar la solicitud de invitación.',
    invalidServiceResponse: isEnglish(language)
      ? 'The invitation service returned an invalid response.'
      : 'La respuesta del servicio de invitaciones no es válida.',
    invalidGuestData: isEnglish(language)
      ? 'The response includes invalid guest data.'
      : 'La respuesta contiene datos de invitados no válidos.',
    connectionError: isEnglish(language)
      ? 'Could not connect to the invitation service. Verify network access and endpoint CORS settings.'
      : 'No se pudo conectar con el servicio de invitaciones. Verifica la conexión y la configuración CORS del endpoint.',
    invalidHttpResponse: isEnglish(language)
      ? 'The invitation service returned an invalid response'
      : 'El servicio de invitaciones devolvió una respuesta no válida',
    queryError: isEnglish(language)
      ? 'Could not fetch the invitation'
      : 'No se pudo consultar la invitación',
    saveError: isEnglish(language)
      ? 'Could not save the responses'
      : 'No se pudieron guardar las respuestas',
  }

  return messages[key]
}

function validarInvitacion(result, language) {
  if (result?.ok !== true) {
    throw new Error(t(language, 'invalidRequest'))
  }

  const invitation = result.invitation
  if (
    !invitation ||
    typeof invitation.nombrePrincipal !== 'string' ||
    !Number.isFinite(invitation.puestosAsignados) ||
    !Number.isFinite(invitation.puestosSinNombre) ||
    !Array.isArray(invitation.invitados)
  ) {
    throw new Error(t(language, 'invalidServiceResponse'))
  }

  const invalidGuest = invitation.invitados.some(
    (guest) =>
      typeof guest.invitadoId !== 'string' ||
      typeof guest.nombre !== 'string' ||
      !['Sí', 'No', 'Pendiente'].includes(guest.confirmacion),
  )
  if (invalidGuest) {
    throw new Error(t(language, 'invalidGuestData'))
  }

  return invitation
}

async function solicitar(url, options, fallbackMessage, language) {
  let response
  try {
    response = await fetch(url, options)
  } catch (error) {
    throw new Error(t(language, 'connectionError'), { cause: error })
  }

  let result
  try {
    result = await response.json()
  } catch (error) {
    throw new Error(`${t(language, 'invalidHttpResponse')} (HTTP ${response.status}).`, {
      cause: error,
    })
  }

  if (!response.ok) {
    throw new Error(`${fallbackMessage} (HTTP ${response.status}).`)
  }

  return validarInvitacion(result, language)
}

function obtenerApiUrl(language) {
  if (!API_URL) throw new Error(t(language, 'missingApiUrl'))
  return API_URL
}

export async function consultarInvitacion(token, language = 'es') {
  if (!token) throw new Error(t(language, 'missingToken'))

  const url = new URL(obtenerApiUrl(language))
  url.searchParams.set('token', token)

  return solicitar(url, undefined, t(language, 'queryError'), language)
}

export async function guardarRespuestas(token, responses, language = 'es') {
  if (!token) throw new Error(t(language, 'missingToken'))
  if (!Array.isArray(responses) || responses.length === 0) {
    throw new Error(t(language, 'missingResponses'))
  }

  return solicitar(obtenerApiUrl(language), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, responses }),
  }, t(language, 'saveError'), language)
}