export default async function handler(req, res) {
  // Só aceita POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email } = req.body

  // Validação básica
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'E-mail inválido' })
  }

  const RESEND_API_KEY  = process.env.RESEND_API_KEY
  const RESEND_AUDIENCE = process.env.RESEND_AUDIENCE

  if (!RESEND_API_KEY || !RESEND_AUDIENCE) {
    return res.status(500).json({ error: 'Configuração incompleta' })
  }

  try {
    // 1. Adiciona na Audience do Resend
    const audienceRes = await fetch(
      `https://api.resend.com/audiences/${RESEND_AUDIENCE}/contacts`,
      {
        method:  'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type':  'application/json',
        },
        body: JSON.stringify({ email, unsubscribed: false }),
      }
    )

    // 409 = e-mail já existe
    if (audienceRes.status === 409) {
      return res.status(409).json({ error: 'E-mail já cadastrado' })
    }

    if (!audienceRes.ok) {
      const err = await audienceRes.json().catch(() => ({}))
      throw new Error(err.message || `Resend error ${audienceRes.status}`)
    }

    // 2. Envia e-mail de boas-vindas
    await fetch('https://api.resend.com/emails', {
      method:  'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        from:    'Klipr <oi@klipr.tech>',
        to:      [email],
        subject: '⚡ Você está na lista do Klipr!',
        html: `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"/></head>
<body style="margin:0;padding:0;background:#060608;font-family:'Helvetica Neue',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#060608;padding:40px 20px">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#0d0d12;border-radius:16px;border:1px solid rgba(255,255,255,0.08);overflow:hidden">

        <tr>
          <td style="background:linear-gradient(135deg,#0d0020,#000d1a);padding:40px 40px 32px;text-align:center">
            <div style="display:inline-block;width:52px;height:52px;background:#7c5cfc;border-radius:13px;line-height:52px;font-size:26px;margin-bottom:20px">⚡</div>
            <h1 style="margin:0;font-size:28px;font-weight:900;color:#f0f0f8;letter-spacing:-0.03em">
              Você está na lista!
            </h1>
          </td>
        </tr>

        <tr>
          <td style="padding:32px 40px">
            <p style="margin:0 0 20px;font-size:16px;color:#c0c0e0;line-height:1.7">
              Olá! Você acabou de garantir seu lugar na lista de espera do
              <strong style="color:#a78bfa">Klipr</strong> —
              a IA de clipping feita pra criador brasileiro.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">
              <tr>
                <td style="background:rgba(0,233,135,0.08);border:1px solid rgba(0,233,135,0.2);border-radius:12px;padding:16px 20px">
                  <p style="margin:0;font-size:15px;color:#00e987">
                    🎁 <strong>30 dias grátis</strong> garantidos quando o Klipr abrir.
                  </p>
                </td>
              </tr>
            </table>

            <p style="margin:0 0 8px;font-size:14px;color:#7070a0">
              O que o Klipr vai fazer por você:
            </p>
            <ul style="margin:0 0 24px;padding:0 0 0 20px;color:#7070a0;font-size:14px;line-height:1.9">
              <li>✂️ Corte automático dos melhores momentos</li>
              <li>💬 Legendas animadas em PT-BR real</li>
              <li>🔍 Busca por palavra-chave no seu vídeo</li>
              <li>📐 Exporta em 9:16, 1:1 e 16:9 automaticamente</li>
            </ul>

            <p style="margin:0;font-size:14px;color:#50506a;line-height:1.6">
              Fique de olho na caixa de entrada —
              você será um dos primeiros a saber quando abrirmos.
            </p>
          </td>
        </tr>

        <tr>
          <td style="padding:20px 40px 32px;border-top:1px solid rgba(255,255,255,0.06);text-align:center">
            <p style="margin:0;font-size:12px;color:#50506a">
              © 2025 Klipr ·
              <a href="https://klipr.tech" style="color:#7070a0;text-decoration:none">klipr.tech</a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
      }),
    })

    return res.status(200).json({ ok: true })

  } catch (err) {
    console.error('Waitlist error:', err)
    return res.status(500).json({ error: 'Erro interno. Tente novamente.' })
  }
}
