const WHITE_LOGO_URL = "https://tradinglekha.com/images/logo1.png";
const DASHBOARD_SHOWCASE_URL = "https://tradinglekha.com/screenshots/showcase/dashbaord.png";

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
            <td align="left" style="padding:28px 36px 22px 36px; border-bottom:1px solid #1f1f24; background-color:#0d0d10;">
              <a href="https://tradinglekha.com" target="_blank" style="text-decoration:none;">
                <img src="${WHITE_LOGO_URL}" alt="Tradinglekha" width="164" style="display:block; width:164px; max-width:100%; height:auto; border:0;">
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
                Tradinglekha &bull; The Discipline-First AI Trading Journal<br>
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

export function buildWelcomeEmailHtml(params: {
  firstName?: string | null;
}): string {
  const greetingName = params.firstName?.trim() || "Trader";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark">
  <title>Welcome to Tradinglekha</title>
</head>
<body style="margin:0; padding:0; background-color:#09090b; font-family:Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color:#fafafa;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#09090b;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px; max-width:600px; background-color:#111114; border:1px solid #27272a; border-radius:20px; overflow:hidden;">
          <tr>
            <td align="left" style="padding:26px 36px 22px 36px; border-bottom:1px solid #1f1f24; background-color:#0d0d10;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <a href="https://tradinglekha.com" target="_blank" style="text-decoration:none;">
                      <img src="${WHITE_LOGO_URL}" alt="Tradinglekha" width="168" style="display:block; width:168px; max-width:100%; height:auto; border:0;">
                    </a>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block; padding:5px 12px; border-radius:999px; background-color:#052e16; border:1px solid #065f46; color:#34d399; font-size:11px; font-weight:700; letter-spacing:1.1px; text-transform:uppercase;">
                      Welcome Aboard
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="left" style="padding:34px 36px 28px 36px;">
              <h1 style="margin:0 0 12px 0; font-size:28px; line-height:1.22; font-weight:800; letter-spacing:-0.03em; color:#ffffff;">
                Welcome to Tradinglekha, ${escapeHtml(greetingName)}
              </h1>
              <p style="margin:0 0 24px 0; font-size:15px; line-height:1.65; color:#a1a1aa;">
                Your discipline-first AI trading journal is live. Stop bleeding profits to emotional leaks &mdash; audit every execution, track true net P&amp;L, and build repeatable edge.
              </p>

              <!-- Dashboard Showcase Preview Frame -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0d0d10; border:1px solid #27272a; border-radius:14px; overflow:hidden; margin-bottom:26px;">
                <tr>
                  <td style="padding:10px 14px; background-color:#18181b; border-bottom:1px solid #27272a; font-size:11px; font-family:'Courier New', Courier, monospace; color:#a1a1aa;">
                    &#9679;&nbsp;&#9679;&nbsp;&#9679;&nbsp;&nbsp;&nbsp;<span style="color:#34d399;">tradinglekha.com/dashboard</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0; background-color:#09090b;">
                    <a href="https://tradinglekha.com/dashboard" target="_blank" style="text-decoration:none; display:block;">
                      <img src="${DASHBOARD_SHOWCASE_URL}" alt="Tradinglekha Dashboard Preview" width="528" style="display:block; width:100%; max-width:528px; height:auto; border:0;">
                    </a>
                  </td>
                </tr>
              </table>

              <!-- How Tradinglekha Works -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#18181b; border:1px solid #27272a; border-radius:14px; margin-bottom:26px;">
                <tr>
                  <td style="padding:22px 24px;">
                    <p style="margin:0 0 16px 0; font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase; color:#34d399;">
                      How You Build Consistency Here
                    </p>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="padding:0 0 14px 0; border-bottom:1px solid #27272a;">
                          <p style="margin:0 0 3px 0; font-size:14px; font-weight:700; color:#ffffff;">
                            <span style="color:#34d399;">01.</span>&nbsp; Sync Trades in Seconds
                          </p>
                          <p style="margin:0; font-size:13px; line-height:1.55; color:#a1a1aa;">
                            Import broker CSVs or upload execution screenshots with AI OCR across Stocks, F&amp;O, Forex, and Crypto.
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:14px 0; border-bottom:1px solid #27272a;">
                          <p style="margin:0 0 3px 0; font-size:14px; font-weight:700; color:#ffffff;">
                            <span style="color:#34d399;">02.</span>&nbsp; 6-Pillar Discipline Score
                          </p>
                          <p style="margin:0; font-size:13px; line-height:1.55; color:#a1a1aa;">
                            Detect revenge trading, over-sizing, and rule breaks with a live 0&ndash;100 execution score and daily habit guardrails.
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:14px 0 0 0;">
                          <p style="margin:0 0 3px 0; font-size:14px; font-weight:700; color:#ffffff;">
                            <span style="color:#34d399;">03.</span>&nbsp; Playbooks &amp; Deep Analytics
                          </p>
                          <p style="margin:0; font-size:13px; line-height:1.55; color:#a1a1aa;">
                            Spot your highest-win-rate setups, best trading hours, and true net P&amp;L after brokerage and charges.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center">
                    <a href="https://tradinglekha.com/dashboard" target="_blank" style="display:inline-block; padding:15px 32px; font-size:15px; font-weight:700; color:#052e16; background-color:#10b981; text-decoration:none; border-radius:12px;">
                      Open Your Dashboard &rarr;
                    </a>
                  </td>
                </tr>
              </table>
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
                Tradinglekha &bull; The Discipline-First AI Trading Journal<br>
                Need help? Reach out anytime at <a href="mailto:support@tradinglekha.com" style="color:#a1a1aa; text-decoration:underline;">support@tradinglekha.com</a>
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
