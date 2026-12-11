function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface EmailTemplateData {
  recipientName: string;
  title: string;
  bodyParagraphs: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  highlightBox?: { label: string; value: string }[];
  footerNote?: string;
}

export function renderMarketLensEmail(data: EmailTemplateData): string {
  const safeName = escapeHtml(data.recipientName || 'MarketLens User');
  const safeTitle = escapeHtml(data.title);
  const safeFooter = escapeHtml(
    data.footerNote ||
      'You received this email from MarketLens ET — Ethiopian Market Price Intelligence & B2B Trade Platform.',
  );

  const paragraphsHtml = data.bodyParagraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#2B4B38;">${escapeHtml(p)}</p>`,
    )
    .join('');

  const highlightHtml =
    data.highlightBox && data.highlightBox.length > 0
      ? `<div style="background-color:#F4F9F5;border:1px solid #D5EFE0;border-radius:12px;padding:14px 16px;margin:16px 0;">
          ${data.highlightBox
            .map(
              (item) =>
                `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px;">
                  <span style="color:#65736A;font-weight:600;">${escapeHtml(item.label)}:</span>
                  <span style="color:#105C3B;font-weight:700;margin-left:8px;">${escapeHtml(item.value)}</span>
                </div>`,
            )
            .join('')}
        </div>`
      : '';

  const safeCtaUrl =
    data.ctaUrl && /^https?:\/\//i.test(data.ctaUrl)
      ? escapeHtml(data.ctaUrl)
      : escapeHtml(`${process.env.FRONTEND_URL || 'http://localhost:5173'}${data.ctaUrl || '/'}`);

  const ctaHtml = data.ctaLabel
    ? `<div style="margin:22px 0 8px 0;text-align:left;">
        <a href="${safeCtaUrl}" style="display:inline-block;background-color:#105C3B;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:12px 22px;border-radius:10px;">
          ${escapeHtml(data.ctaLabel)}
        </a>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F1EA;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E1E8E2;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="background-color:#105C3B;padding:20px 28px;">
              <div style="font-size:18px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">
                MarketLens ET
              </div>
              <div style="font-size:11px;color:#A7F3D0;margin-top:2px;">
                Better Prices. Stronger Communities.
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px 0;font-size:20px;font-weight:800;color:#17231D;">${safeTitle}</h1>
              <p style="margin:0 0 14px 0;font-size:14px;color:#17231D;font-weight:600;">Hello ${safeName},</p>
              ${paragraphsHtml}
              ${highlightHtml}
              ${ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#FAFBF9;border-top:1px solid #E1E8E2;padding:16px 28px;">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#65736A;">${safeFooter}</p>
              <p style="margin:6px 0 0 0;font-size:11px;color:#8C9A90;">
                Manage your notification preferences in MarketLens ET &gt; Notification Settings.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
