const WHITE_LOGO_URL = "https://tradinglekha.com/images/logo1.png";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function buildOtpEmailHtml(params: {
  subject: string;
  description: string;
  code: string;
}): string {
  const { subject, description, code } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0; padding:0; background-color:#09090b; font-family:Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color:#fafafa;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#09090b;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" style="width:520px; max-width:520px; background-color:#111114; border:1px solid #27272a; border-radius:18px; overflow:hidden;">
          <tr>
            <td align="center" style="padding:20px 24px; border-bottom:1px solid #1f1f24; background-color:#0d0d10;">
              <a href="https://tradinglekha.com" target="_blank" style="text-decoration:none; display:inline-block; margin:0; padding:0;">
                <img src="${WHITE_LOGO_URL}" alt="Tradinglekha" width="240" style="display:block; width:240px; max-width:100%; height:auto; margin:0 auto; padding:0; border:0;">
              </a>
            </td>
          </tr>
          <tr>
            <td align="left" style="padding:32px 36px;">
              <span style="display:inline-block; padding:5px 12px; border-radius:999px; background-color:#052e16; border:1px solid #065f46; color:#34d399; font-size:11px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; margin-bottom:16px;">
                Security Verification
              </span>
              <h1 style="margin:0 0 10px 0; font-size:23px; line-height:1.3; font-weight:700; letter-spacing:-0.02em; color:#fafafa;">
                ${escapeHtml(subject)}
              </h1>
              <p style="margin:0 0 24px 0; font-size:14px; line-height:1.65; color:#a1a1aa;">
                ${escapeHtml(description)}
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#18181b; border:1px solid #27272a; border-radius:14px;">
                <tr>
                  <td align="center" style="padding:26px 16px;">
                    <p style="margin:0 0 10px 0; font-size:11px; line-height:1.4; font-weight:700; letter-spacing:1.6px; text-transform:uppercase; color:#34d399; text-align:center;">
                      One-Time Verification Code
                    </p>
                    <p style="margin:0; font-family:'Courier New', Courier, monospace; font-size:38px; line-height:1.2; font-weight:700; letter-spacing:10px; color:#ffffff; text-align:center;">
                      ${escapeHtml(code)}
                    </p>
                  </td>
                </tr>
              </table>
              <p style="margin:22px 0 0 0; font-size:13px; line-height:1.6; color:#a1a1aa;">
                This code expires in <strong style="color:#fafafa; font-weight:600;">10 minutes</strong>. Never share it with anyone &mdash; the Tradinglekha team will never ask for it.
              </p>
              <p style="margin:8px 0 0 0; font-size:13px; line-height:1.6; color:#71717a;">
                Didn&rsquo;t request this? You can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:22px 36px; background-color:#0d0d10; border-top:1px solid #1f1f24;">
              <p style="margin:0 0 10px 0; font-size:12px; line-height:1.5; color:#a1a1aa; text-align:center;">
                <a href="https://tradinglekha.com" target="_blank" style="color:#fafafa; font-weight:600; text-decoration:none;">Website</a>
                &nbsp;&nbsp;&bull;&nbsp;&nbsp;
                <a href="https://x.com/tradinglekha" target="_blank" style="color:#fafafa; font-weight:600; text-decoration:none;">X (Twitter)</a>
                &nbsp;&nbsp;&bull;&nbsp;&nbsp;
                <a href="https://www.instagram.com/tradinglekha" target="_blank" style="color:#fafafa; font-weight:600; text-decoration:none;">Instagram</a>
              </p>
              <p style="margin:0; font-size:11px; line-height:1.6; color:#71717a; text-align:center;">
                Tradinglekha &bull; Free Trading Journal for Traders<br>
                Automated security email &mdash; please do not reply.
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
