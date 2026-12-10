import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL;
// onboarding@resend.dev funziona senza dominio verificato ma consegna solo
// all'email del proprietario dell'account Resend: va bene per la casella di
// supporto. Con un dominio verificato impostare RESEND_FROM.
const RESEND_FROM = process.env.RESEND_FROM || 'Taskly <onboarding@resend.dev>';

// Encode untrusted values before they enter the HTML email body so a
// submission cannot inject markup into the operator's inbox.
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

export async function POST(request: Request) {
  try {
    const { message, email, name } = await request.json();

    if (!message || !String(message).trim()) {
      return NextResponse.json(
        { error: 'Scrivi un messaggio prima di inviare.' },
        { status: 400 }
      );
    }

    const nomePulito = name ? String(name).trim().slice(0, 100) : '';
    const emailPulita = email ? String(email).trim().toLowerCase().slice(0, 254) : '';
    const messaggioPulito = String(message).trim().slice(0, 5000);

    if (!resend || !SUPPORT_EMAIL) {
      console.error('Support form: RESEND_API_KEY o SUPPORT_EMAIL mancanti');
      return NextResponse.json(
        { error: 'Invio non configurato sul server.' },
        { status: 503 }
      );
    }

    if (emailPulita) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailPulita)) {
        return NextResponse.json(
          { error: 'Email non valida.' },
          { status: 400 }
        );
      }
    }

    try {
      const { error: sendError } = await resend.emails.send({
        from: RESEND_FROM,
        to: SUPPORT_EMAIL,
        ...(emailPulita ? { replyTo: emailPulita } : {}),
        subject: `Nuovo feedback${nomePulito ? ` da ${nomePulito.replace(/[\r\n]+/g, ' ')}` : ''}`,
        html: `
          <h2>Nuovo feedback</h2>
          <p><strong>Nome:</strong> ${escapeHtml(nomePulito) || 'Anonimo'}</p>
          <p><strong>Email:</strong> ${escapeHtml(emailPulita) || 'non fornita'}</p>
          <p><strong>Messaggio:</strong></p>
          <p>${escapeHtml(messaggioPulito)}</p>
        `,
      });
      // L'SDK restituisce l'errore invece di lanciarlo: senza questo controllo
      // un invio rifiutato da Resend risultava riuscito.
      if (sendError) throw new Error(sendError.message);
    } catch (emailError) {
      console.error('Email send error:', emailError);
      return NextResponse.json(
        { error: 'Errore invio email.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Supporto error:', error);
    return NextResponse.json(
      { error: 'Errore del server.' },
      { status: 500 }
    );
  }
}